declare module '*.module.css' {
  const classes: Record<string, string> & { readonly field: string }
  export default classes
}
