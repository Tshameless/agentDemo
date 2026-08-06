import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, AIMessage, ToolMessage, BaseMessage } from '@langchain/core/messages';
import { allTools } from '../tools/index.js';
import { logger } from '../utils/logger.js';

export async function runSimpleAgent(userPrompt: string, apiKey?: string, baseUrl?: string, modelName: string = 'gpt-4o-mini') {
  logger.info(`=== 启动【原生 ReAct Agent 模式】 ===`);
  
  // 如果没有 API Key，使用内置逻辑分发模拟器，供演示使用
  if (!apiKey || apiKey.trim() === '') {
    return await runMockAgent(userPrompt);
  }

  // 初始化 LLM 并绑定工具
  const llm = new ChatOpenAI({
    openAIApiKey: apiKey,
    configuration: {
      baseURL: baseUrl || undefined,
    },
    modelName: modelName,
    temperature: 0.1,
  }).bindTools(allTools);

  const messages: BaseMessage[] = [new HumanMessage(userPrompt)];
  const maxLoops = 5; // 防死循环保护

  for (let step = 1; step <= maxLoops; step++) {
    logger.info(`--- Loop Iteration #${step} ---`);
    
    // 1. 调用模型思考
    const response = await llm.invoke(messages);
    messages.push(response);

    // 2. 检查模型是否有工具调用意图
    const toolCalls = response.tool_calls;
    if (!toolCalls || toolCalls.length === 0) {
      logger.success('Agent 完成了最终回答，无需继续调用工具。');
      return response.content;
    }

    // 3. 执行工具调用并收集结果
    for (const call of toolCalls) {
      logger.thought(`Agent 决定调用工具 [${call.name}]，理由/参数: ${JSON.stringify(call.args)}`);
      
      const targetTool = allTools.find(t => t.name === call.name);
      if (targetTool) {
        const resultString = await targetTool.invoke(call.args);
        // 将工具执行结果作为 ToolMessage 塞回上下文
        messages.push(new ToolMessage({
          content: typeof resultString === 'string' ? resultString : JSON.stringify(resultString),
          tool_call_id: call.id || 'tool_call_id',
        }));
      } else {
        logger.error(`未找到匹配的工具: ${call.name}`);
      }
    }
  }

  return '达到最大循环轮数 limit，停止继续执行。';
}

/**
 * 演示 / 备用模拟器 (Mock Mode)：无需 API Key 即可展示 Agent 的“思考-调用-回答”过程
 */
async function runMockAgent(userPrompt: string) {
  logger.warn('未检测到有效的 OPENAI_API_KEY，自动进入【演示/模拟 (Mock) Agent 模式】');
  logger.info(`用户输入: "${userPrompt}"`);

  if (userPrompt.includes('天气')) {
    logger.thought('正在分析用户意图... 检测到包含“天气”，决策调用工具 `get_weather`');
    const weatherTool = allTools.find(t => t.name === 'get_weather')!;
    const cityMatch = userPrompt.match(/(北京|上海|广州|深圳|杭州)/);
    const city = cityMatch ? cityMatch[0] : '上海';
    
    const result = await weatherTool.invoke({ city });
    const parsed = JSON.parse(result as string);
    return `[Mock Agent] 已经帮您查询了 ${parsed.city} 的天气：目前天气${parsed.condition}，气温 ${parsed.temp}，相对湿度 ${parsed.humidity}。`;
  } 
  
  if (userPrompt.includes('算') || userPrompt.match(/[\d+\-*/()]/)) {
    logger.thought('正在分析用户意图... 检测到计算意图，决策调用工具 `calculator`');
    const calcTool = allTools.find(t => t.name === 'calculator')!;
    const exprMatch = userPrompt.match(/[0-9+\-*/().\s]{3,}/);
    const expr = exprMatch ? exprMatch[0].trim() : '25 * 4';
    
    const result = await calcTool.invoke({ expression: expr });
    const parsed = JSON.parse(result as string);
    return `[Mock Agent] 计算公式为 \`${parsed.expression}\`，计算结果是：**${parsed.result}**。`;
  }

  logger.thought('用户提问属于通用问答，无需调用额外工具，直接回答。');
  return `[Mock Agent] 这是一个模拟回答：Agent 接收到了您的提问：“${userPrompt}”。在实际配置了 API Key 后，系统会通过云端大模型实时生成自然语言回答！`;
}
