export function homeFor(user) {
  if (!user) return "/";
  if (user.role === "Teacher") {
    return user.teacherState === "SUSPENDED" ? "/settings" : "/teacher";
  }
  if (user.role === "Content Manager") return "/content";
  if (user.role === "Admin") return "/admin";
  return "/dashboard";
}
