import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateEmployeeRecordDto,
  CreateLeaveRecordDto,
  UpdateEmployeeRecordDto,
} from './people.dto';

@Injectable()
export class PeopleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listEmployees(user: AuthenticatedUser) {
    const employees = await this.prisma.employee.findMany({
      where: this.employeeScope(user),
      include: {
        branch: { select: { id: true, name: true, code: true } },
        department: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ status: 'asc' }, { lastName: 'asc' }, { firstName: 'asc' }],
    });
    return employees.map(({ salary, ...employee }) => ({
      ...employee,
      ...(user.permissions.includes('hr.compensation')
        ? { salary: salary.toNumber() }
        : {}),
    }));
  }

  async createEmployee(
    user: AuthenticatedUser,
    input: CreateEmployeeRecordDto,
    ip?: string,
  ) {
    const branch = await this.requireBranch(user, input.branchId);
    const department = await this.prisma.department.findFirst({
      where: { id: input.departmentId, branchId: branch.id, isActive: true },
      select: { id: true },
    });
    if (!department)
      throw new BadRequestException(
        'Choose an active department in the selected branch',
      );
    if (
      input.salary !== undefined &&
      !user.permissions.includes('hr.compensation')
    )
      throw new ForbiddenException(
        'Compensation access is required to set salary',
      );
    try {
      const employee = await this.prisma.employee.create({
        data: {
          empNo: input.empNo.trim().toUpperCase(),
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          email: input.email.trim().toLowerCase(),
          phone: input.phone?.trim() || null,
          dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
          joinDate: new Date(input.joinDate),
          status: input.status ?? 'Active',
          position: input.position.trim(),
          salary: input.salary ?? 0,
          salaryType: input.salaryType ?? 'Monthly',
          branchId: branch.id,
          departmentId: department.id,
        },
        include: {
          branch: { select: { id: true, name: true, code: true } },
          department: { select: { id: true, name: true, code: true } },
        },
      });
      await this.audit.record({
        action: 'hr.employee_created',
        entityType: 'Employee',
        entityId: employee.id,
        userId: user.id,
        ipAddress: ip,
        metadata: { empNo: employee.empNo, branchId: employee.branchId },
      });
      const { salary, ...safe } = employee;
      return {
        ...safe,
        ...(user.permissions.includes('hr.compensation')
          ? { salary: salary.toNumber() }
          : {}),
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new ConflictException(
          'An employee already uses this number or email',
        );
      throw error;
    }
  }

  async updateEmployee(
    user: AuthenticatedUser,
    id: string,
    input: UpdateEmployeeRecordDto,
    ip?: string,
  ) {
    const current = await this.prisma.employee.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Employee record not found');
    await this.requireBranch(user, current.branchId);
    if (input.salary !== undefined || input.salaryType !== undefined) {
      if (!user.permissions.includes('hr.compensation'))
        throw new ForbiddenException(
          'Compensation access is required to change salary',
        );
    }
    const branchId = input.branchId ?? current.branchId;
    const branch = await this.requireBranch(user, branchId);
    const departmentId = input.departmentId ?? current.departmentId;
    const department = await this.prisma.department.findFirst({
      where: { id: departmentId, branchId: branch.id, isActive: true },
      select: { id: true },
    });
    if (!department)
      throw new BadRequestException(
        'Choose an active department in the selected branch',
      );
    const updated = await this.prisma.employee.update({
      where: { id },
      data: {
        phone:
          input.phone === undefined ? undefined : input.phone?.trim() || null,
        dateOfBirth:
          input.dateOfBirth === undefined
            ? undefined
            : input.dateOfBirth
              ? new Date(input.dateOfBirth)
              : null,
        status: input.status,
        position: input.position?.trim(),
        salary: input.salary,
        salaryType: input.salaryType,
        branchId: branch.id,
        departmentId: department.id,
      },
      include: {
        branch: { select: { id: true, name: true, code: true } },
        department: { select: { id: true, name: true, code: true } },
      },
    });
    await this.audit.record({
      action: 'hr.employee_updated',
      entityType: 'Employee',
      entityId: id,
      userId: user.id,
      ipAddress: ip,
      metadata: { fields: Object.keys(input) },
    });
    const { salary, ...safe } = updated;
    return {
      ...safe,
      ...(user.permissions.includes('hr.compensation')
        ? { salary: salary.toNumber() }
        : {}),
    };
  }

  async listLeave(user: AuthenticatedUser) {
    return this.prisma.leaveRequest.findMany({
      where: { employee: this.employeeScope(user) },
      include: {
        employee: {
          select: {
            id: true,
            empNo: true,
            firstName: true,
            lastName: true,
            position: true,
            branch: { select: { id: true, name: true } },
            department: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createLeave(
    user: AuthenticatedUser,
    input: CreateLeaveRecordDto,
    ip?: string,
  ) {
    const employee = await this.prisma.employee.findUnique({
      where: { id: input.employeeId },
      select: { id: true, email: true, branchId: true },
    });
    if (!employee) throw new NotFoundException('Employee record not found');
    await this.requireBranch(user, employee.branchId);
    if (
      employee.email.toLowerCase() !== user.email.toLowerCase() &&
      !user.permissions.includes('hr.manage')
    )
      throw new ForbiddenException(
        'You can only submit leave for your own employee record',
      );
    const startDate = new Date(input.startDate);
    const endDate = new Date(input.endDate);
    if (endDate < startDate)
      throw new BadRequestException(
        'Leave end date must be on or after the start date',
      );
    const overlap = await this.prisma.leaveRequest.findFirst({
      where: {
        employeeId: employee.id,
        status: { in: ['Pending', 'Approved'] },
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      select: { id: true },
    });
    if (overlap)
      throw new ConflictException(
        'This employee already has a pending or approved leave request during those dates',
      );
    const created = await this.prisma.leaveRequest.create({
      data: {
        employeeId: employee.id,
        leaveType: input.leaveType,
        startDate,
        endDate,
        days: input.days,
        reason: input.reason?.trim() || null,
        status: 'Pending',
      },
      include: {
        employee: { select: { empNo: true, firstName: true, lastName: true } },
      },
    });
    await this.audit.record({
      action: 'hr.leave_requested',
      entityType: 'LeaveRequest',
      entityId: created.id,
      userId: user.id,
      ipAddress: ip,
      metadata: { employeeId: employee.id, days: input.days },
    });
    return created;
  }

  async decideLeave(
    user: AuthenticatedUser,
    id: string,
    status: 'Approved' | 'Rejected',
    ip?: string,
  ) {
    const request = await this.prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        employee: { select: { id: true, email: true, branchId: true } },
      },
    });
    if (!request) throw new NotFoundException('Leave request not found');
    await this.requireBranch(user, request.employee.branchId);
    if (request.employee.email.toLowerCase() === user.email.toLowerCase())
      throw new ForbiddenException('You cannot approve your own leave request');
    if (request.status !== 'Pending')
      throw new BadRequestException(
        'Only pending leave requests can be decided',
      );
    const updated = await this.prisma.leaveRequest.update({
      where: { id },
      data: { status, approvedBy: user.id },
      include: {
        employee: { select: { empNo: true, firstName: true, lastName: true } },
      },
    });
    await this.audit.record({
      action: 'hr.leave_decided',
      entityType: 'LeaveRequest',
      entityId: id,
      userId: user.id,
      ipAddress: ip,
      metadata: { from: request.status, to: status },
    });
    return updated;
  }

  private employeeScope(user: AuthenticatedUser): Prisma.EmployeeWhereInput {
    if (
      user.permissions.includes('users.manage') ||
      user.permissions.includes('branches.manage')
    )
      return {};
    if (!user.branch) return { id: '__no_matching_branch__' };
    return { branchId: user.branch.id };
  }

  private async requireBranch(user: AuthenticatedUser, branchId: string) {
    if (
      !user.permissions.includes('branches.manage') &&
      user.branch?.id !== branchId
    )
      throw new ForbiddenException(
        'This employee record is outside your branch',
      );
    const branch = await this.prisma.branch.findFirst({
      where: { id: branchId, isActive: true },
      select: { id: true },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    return branch;
  }
}
