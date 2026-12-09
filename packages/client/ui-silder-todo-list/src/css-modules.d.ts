/** CSS Modules 的类型声明：默认导出“类名 -> 编译后类名”的映射。 */
declare module '*.module.css' {
  // field 在布局中必然存在，因此单独列为只读属性。
  const classes: Record<string, string> & { readonly field: string }
  export default classes
}
