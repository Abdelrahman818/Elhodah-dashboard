import { UserProvider } from "@/context/UserContext";
import { Toaster } from "react-hot-toast";
import "@/styles/globals.css";

export const metadata = {
  title: "لوحة إدارة El Hoda",
  description: "إدارة متجر El Hoda",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <Toaster position="top-center" reverseOrder={false} />
        <UserProvider>{children}</UserProvider>
      </body>
    </html>
  );
}
