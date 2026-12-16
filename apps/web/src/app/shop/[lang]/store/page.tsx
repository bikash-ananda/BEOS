import Storefront from "@/components/storefront/storefront";
type Props = { params: Promise<{ lang: string }> };
export default async function ShopHome({ params }: Props) {
  const { lang } = await params;
  return <Storefront lang={lang} />;
}
