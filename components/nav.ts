export function isActive(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/" || pathname.startsWith("/song")
    : pathname.startsWith(href);
}
