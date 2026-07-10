import "./globals.css";

export const metadata = {
  title: "생활대신말해줌",
  description: "일상 요청과 문의 메시지를 정중하게 정리해주는 웹앱",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
