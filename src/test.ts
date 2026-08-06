import dotenv from 'dotenv';
import { runSimpleAgent } from './agent/simpleAgent.js';
import { runLangGraphAgent } from './agent/langgraphAgent.js';
import { logger } from './utils/logger.js';

dotenv.config();

const apiKey = process.env.OPENAI_API_KEY;
const baseUrl = process.env.OPENAI_BASE_URL;
const modelName = process.env.MODEL_NAME || 'gpt-4o-mini';

async function testAll() {
  logger.info(`========== 真实 API 测试开始 [模型: ${modelName}] ==========`);

  console.log('\n--- 测试 1: 原生 ReAct 模式（天气查询） ---');
  const res1 = await runSimpleAgent('上海今天天气怎么样？', apiKey, baseUrl, modelName);
  logger.success(`回答 1: ${res1}`);

  console.log('\n--- 测试 2: 原生 ReAct 模式（数学计算） ---');
  const res2 = await runSimpleAgent('帮我计算一下 (128 * 45) + 350', apiKey, baseUrl, modelName);
  logger.success(`回答 2: ${res2}`);

  console.log('\n--- 测试 3: LangGraph.js 模式（系统查询） ---');
  const res3 = await runLangGraphAgent('帮我查询当前精准的系统时间与环境', apiKey, baseUrl, modelName);
  logger.success(`回答 3: ${res3}`);

  logger.info('========== 自动化测试完成 ==========');
}

testAll().catch((err) => {
  logger.error(`测试未通过: ${err.message}`);
  process.exit(1);
});
