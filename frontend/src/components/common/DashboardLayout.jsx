import Navbar from "../../pages/Navbar";

export default function DashboardLayout({ title, children }) {
  return (
    <div className="app-shell min-h-screen">
      <Navbar />
      <main className="min-h-screen">
        <div
          className="app-content-shell p-4 p-lg-5"
          style={{
            paddingTop: "24px",
            maxWidth: "1520px",
            margin: "0 auto",
          }}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
