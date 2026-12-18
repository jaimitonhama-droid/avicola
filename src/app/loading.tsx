export default function Loading() {
  return (
    <div className="min-h-screen bg-[#FBF7EF]">
      <div className="h-1 w-full overflow-hidden bg-[#DCF0DF]">
        <div className="h-full w-1/3 animate-pulse rounded-r-full bg-[#2F6B3A]" />
      </div>
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded-xl bg-[#EAE5D8]" />
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="h-44 animate-pulse rounded-2xl bg-white" />
          <div className="h-44 animate-pulse rounded-2xl bg-white" />
          <div className="h-44 animate-pulse rounded-2xl bg-white" />
        </div>
      </div>
    </div>
  );
}
