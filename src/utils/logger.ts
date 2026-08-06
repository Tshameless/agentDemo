/**
 * 格式化终端日志输出工具
 */

export const logger = {
  info: (msg: string) => console.log(`\x1b[36m[INFO]\x1b[0m ${msg}`),
  success: (msg: string) => console.log(`\x1b[32m[SUCCESS]\x1b[0m ${msg}`),
  warn: (msg: string) => console.log(`\x1b[33m[WARN]\x1b[0m ${msg}`),
  error: (msg: string) => console.log(`\x1b[31m[ERROR]\x1b[0m ${msg}`),
  thought: (msg: string) => console.log(`\x1b[35m[THOUGHT / REASONING]\x1b[0m ${msg}`),
  tool: (name: string, args: any) => console.log(`\x1b[34m[TOOL CALL]\x1b[0m 🛠️  执行工具 \x1b[1m${name}\x1b[0m，参数:`, JSON.stringify(args)),
  toolResult: (name: string, result: any) => console.log(`\x1b[34m[TOOL RESULT]\x1b[0m 🔄 工具 \x1b[1m${name}\x1b[0m 返回:`, JSON.stringify(result)),
};
