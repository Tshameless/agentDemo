import { StateGraph, Annotation, END, START } from '@langchain/langgraph';
import { ToolNode } from '@langchain/langgraph/prebuilt';
import { ChatOpenAI } from '@langchain/openai';
import { BaseMessage, HumanMessage } from '@langchain/core/messages';
import { allTools } from '../tools/index.js';
import { logger } from '../utils/logger.js';

/**
 * 1. 定义 State (状态结构)
 * LangGraph 中的每个节点都会读取并更新这个 State
 */
const AgentState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y), // 新消息追加到数组
  }),
});

export async function runLangGraphAgent(userPrompt: string, apiKey?: string, baseUrl?: string, modelName: string = 'gpt-4o-mini') {
  logger.info(`=== 启动【LangGraph.js 状态图 Agent 模式】 ===`);

  if (!apiKey || apiKey.trim() === '') {
    logger.warn('LangGraph 模式需要配置 OPENAI_API_KEY。即将为您使用轻量演示引擎替代演示...');
    return `[LangGraph Mock] Agent 状态图接收到了指令：“${userPrompt}”。在配置 API Key 后，LangGraph 将自动通过 Node-Edge 条件路由完成状态转换与工具执行。`;
  }

  // 2. 初始化 LLM 并绑定工具
  const model = new ChatOpenAI({
    openAIApiKey: apiKey,
    configuration: {
      baseURL: baseUrl || undefined,
    },
    modelName: modelName,
    temperature: 0.1,
  }).bindTools(allTools);

  // 3. 定义 Agent 节点 (Call Model Node)
  async function callModel(state: typeof AgentState.State) {
    logger.info('[LangGraph Node: Agent] 模型开始思考节点...');
    const response = await model.invoke(state.messages);
    return { messages: [response] };
  }

  // 4. 定义条件边路由逻辑 (Should Continue Edge)
  function shouldContinue(state: typeof AgentState.State) {
    const messages = state.messages;
    const lastMessage = messages[messages.length - 1] as any;
    
    // 如果 LLM 输出了 tool_calls，流转到 toolNode；否则流转到 END
    if (lastMessage.tool_calls && lastMessage.tool_calls.length > 0) {
      logger.thought(`[LangGraph Branch] 条件跳转 -> 执行工具节点 (ToolNode)`);
      return 'tools';
    }
    logger.thought(`[LangGraph Branch] 条件跳转 -> 任务结束 (END)`);
    return END;
  }

  // 5. 实例化预置的 ToolNode
  const toolNode = new ToolNode(allTools);

  // 6. 构建状态图 (Graph Builder)
  const workflow = new StateGraph(AgentState)
    .addNode('agent', callModel)
    .addNode('tools', toolNode)
    .addEdge(START, 'agent')
    .addConditionalEdges('agent', shouldContinue)
    .addEdge('tools', 'agent'); // 工具执行完毕后，回传给 agent 节点继续思考

  // 编译生成可执行 Agent 图
  const app = workflow.compile();

  // 7. 执行 Agent 任务
  logger.info(`开始运行 LangGraph Workflow...`);
  const finalState = await app.invoke({
    messages: [new HumanMessage(userPrompt)],
  });

  const lastMessage = finalState.messages[finalState.messages.length - 1];
  return lastMessage.content;
}
