import readline from 'readline';
import dotenv from 'dotenv';
import { runSimpleAgent } from './agent/simpleAgent.js';
import { runLangGraphAgent } from './agent/langgraphAgent.js';
import { logger } from './utils/logger.js';

// 加载环境变量
dotenv.config();

const apiKey = process.env.OPENAI_API_KEY;
const baseUrl = process.env.OPENAI_BASE_URL;
const modelName = process.env.MODEL_NAME || 'gpt-4o-mini';

async function main() {
  console.log('\n==================================================');
  console.log('🤖 欢迎体验 TypeScript / Node.js AI Agent Demo');
  console.log('==================================================');
  console.log(`当前模型: \x1b[33m${modelName}\x1b[0m`);
  console.log(`API Key 配置: ${apiKey ? '\x1b[32m已配置\x1b[0m' : '\x1b[33m未配置 (启用 Mock 演示模式)\x1b[0m'}`);
  console.log('可用示例问题：');
  console.log('  1. 查天气：上海今天天气怎么样？');
  console.log('  2. 算数学：帮我计算一下 (128 * 45) + 350');
  console.log('  3. 查系统：现在的系统时间与环境是什么？');
  console.log('==================================================\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = () => {
    rl.question('\n💬 请输入您的提示词/指令 (输入 q 退出): ', async (input) => {
      const prompt = input.trim();
      if (prompt.toLowerCase() === 'q' || prompt.toLowerCase() === 'exit') {
        logger.info('感谢使用，程序已退出！');
        rl.close();
        process.exit(0);
      }

      if (!prompt) {
        askQuestion();
        return;
      }

      try {
        console.log('\n请选择运行模式:');
        console.log(' [1] 原生 ReAct 模式 (简单直观，便于阅读源码核心逻辑)');
        console.log(' [2] LangGraph.js 模式 (基于状态图编排，生产级架构)');
        
        rl.question('请输入选项 [默认 1]: ', async (choice) => {
          const selectedMode = choice.trim() === '2' ? 'langgraph' : 'simple';
          console.log('\n---------------- 运行日志 ----------------');
          
          let response = '';
          if (selectedMode === 'langgraph') {
            response = await runLangGraphAgent(prompt, apiKey, baseUrl, modelName);
          } else {
            response = await runSimpleAgent(prompt, apiKey, baseUrl, modelName);
          }

          console.log('------------------------------------------');
          logger.success(`Agent 最终回答:\n\n${response}\n`);
          askQuestion();
        });
      } catch (err: any) {
        logger.error(`运行出错: ${err.message}`);
        askQuestion();
      }
    });
  };

  askQuestion();
}

main().catch((err) => {
  logger.error(`初始化异常: ${err.message}`);
});
