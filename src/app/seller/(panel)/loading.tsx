export default function SellerLoading() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Yüklənir">
      <div className="skeleton h-9 w-32" />
      <div className="skeleton h-44 w-full" />
      <div className="skeleton h-32 w-full" />
    </div>
  );
}
