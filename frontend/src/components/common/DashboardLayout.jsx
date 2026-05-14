import Navbar from "../../pages/Navbar";

export default function DashboardLayout({ title, children }) {
  return (
    <div className="app-shell min-h-screen w-full">
      <Navbar />
      <main className="min-h-screen w-full">
        <div className="app-content-shell w-full p-0">
          {children}
        </div>
      </main>
    </div>
  );
}
