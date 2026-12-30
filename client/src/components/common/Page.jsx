// Standard page container: consistent width and spacing across all signed-in screens.
const Page = ({ children, narrow = false, className = "" }) => (
  <div className={`mx-auto w-full px-4 py-7 sm:px-6 sm:py-9 lg:px-8 ${narrow ? "max-w-3xl" : "max-w-7xl"} ${className}`}>
    <div className="space-y-7">{children}</div>
  </div>
);

export default Page;
