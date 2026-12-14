import StaffLogin from "@/components/StaffLogin";
export const metadata = { title: "Espace équipe" };
export default async function Page({ searchParams }) {
  const { next } = await searchParams;
  return <StaffLogin next={next} />;
}
