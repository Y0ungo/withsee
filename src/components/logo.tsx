// 함께봄 표지: 겹친 두 원(함께 + 봄). 이 앱만의 단순 도형이며 다른 서비스의 로고를 쓰지 않는다.
export function LogoMark({ inverse = false }: { inverse?: boolean }) {
  const a = inverse ? "#ffffff" : "#256ef4";
  const b = inverse ? "#ffffffb3" : "#0b50d0";
  return (
    <svg className="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="12" cy="16" r="9" fill="none" stroke={a} strokeWidth="3" />
      <circle cx="20" cy="16" r="9" fill="none" stroke={b} strokeWidth="3" />
      <circle cx="16" cy="16" r="2.5" fill={a} />
    </svg>
  );
}

const PATHS: Record<string, string> = {
  // 연필(관찰)
  teacher: "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4",
  // 사람 셋(학급)
  homeroom: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M12 20c0-3 2-5 4-5 3 0 6 2 6 5",
  // 손 잡기(지원)
  specialist: "M12 21s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z",
  // 서류(협의)
  data: "M12 16V4m-5 5 5-5 5 5M5 20h14",
  admin: "M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7",
};

export function RoleIcon({ role }: { role: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[role] ?? PATHS.admin} />
    </svg>
  );
}
