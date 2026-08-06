import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { logger } from '../utils/logger.js';

/**
 * 工具 1: 城市天气查询
 */
export const weatherTool = tool(
  async ({ city }: { city: string }) => {
    logger.tool('get_weather', { city });
    
    // 模拟天气数据服务
    const mockWeatherData: Record<string, { temp: string; condition: string; humidity: string }> = {
      '北京': { temp: '26°C', condition: '晴朗', humidity: '45%' },
      '上海': { temp: '29°C', condition: '多云', humidity: '65%' },
      '广州': { temp: '32°C', condition: '雷阵雨', humidity: '80%' },
      '深圳': { temp: '31°C', condition: '多云', humidity: '75%' },
      '杭州': { temp: '28°C', condition: '小雨', humidity: '70%' },
    };

    const weather = mockWeatherData[city] || { temp: '25°C', condition: '微风', humidity: '50%' };
    const result = { city, ...weather, updateTime: new Date().toLocaleTimeString('zh-CN') };
    
    logger.toolResult('get_weather', result);
    return JSON.stringify(result);
  },
  {
    name: 'get_weather',
    description: '获取指定城市的实时天气信息（如温度、天气状况、湿度等）。',
    schema: z.object({
      city: z.string().describe('需要查询天气的城市名称，例如：北京、上海、广州'),
    }),
  }
);

/**
 * 工具 2: 数学计算器
 */
export const calculatorTool = tool(
  async ({ expression }: { expression: string }) => {
    logger.tool('calculator', { expression });
    
    try {
      // 安全求值简单表达式
      // 过滤危险字符
      const sanitized = expression.replace(/[^0-9+\-*/().\s]/g, '');
      const evalResult = Function(`"use strict"; return (${sanitized})`)();
      
      const result = { expression, result: evalResult };
      logger.toolResult('calculator', result);
      return JSON.stringify(result);
    } catch (err: any) {
      const errorRes = { expression, error: '计算算式格式错误: ' + err.message };
      logger.toolResult('calculator', errorRes);
      return JSON.stringify(errorRes);
    }
  },
  {
    name: 'calculator',
    description: '计算标准的数学算式，例如：(25 * 4) + 100',
    schema: z.object({
      expression: z.string().describe('标准的数学表达式'),
    }),
  }
);

/**
 * 工具 3: 获取系统时间与状态信息
 */
export const systemInfoTool = tool(
  async () => {
    logger.tool('get_system_info', {});
    
    const info = {
      currentTime: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }),
      timezone: 'Asia/Shanghai (UTC+8)',
      nodeVersion: process.version,
      platform: process.platform,
    };

    logger.toolResult('get_system_info', info);
    return JSON.stringify(info);
  },
  {
    name: 'get_system_info',
    description: '获取当前的精准系统时间、时区以及 Node.js 运行环境信息。',
    schema: z.object({}),
  }
);

export const allTools = [weatherTool, calculatorTool, systemInfoTool];
