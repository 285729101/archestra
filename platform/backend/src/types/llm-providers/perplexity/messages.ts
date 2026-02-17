import { z } from "zod";

const FunctionToolCallSchema = z
  .object({
    id: z.string(),
    type: z.enum(["function"]),
    function: z
      .object({
        arguments: z.string(),
        name: z.string(),
      })
      .describe(`https://docs.perplexity.ai/api-reference/chat-completions`),
  })
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

export const ToolCallSchema = z
  .union([FunctionToolCallSchema])
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

const ContentPartTextSchema = z
  .object({
    type: z.enum(["text"]),
    text: z.string(),
  })
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

const ContentPartImageSchema = z
  .object({
    type: z.enum(["image_url"]),
    image_url: z
      .object({
        url: z.string(),
        detail: z.enum(["auto", "low", "high"]).optional(),
      })
      .describe(`https://docs.perplexity.ai/api-reference/chat-completions`),
  })
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

const ContentPartSchema = z
  .union([ContentPartTextSchema, ContentPartImageSchema])
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

const SystemMessageParamSchema = z
  .object({
    role: z.enum(["system"]),
    content: z.string(),
    name: z.string().optional(),
  })
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

const UserMessageParamSchema = z
  .object({
    role: z.enum(["user"]),
    content: z.union([z.string(), z.array(ContentPartSchema)]),
    name: z.string().optional(),
  })
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

const AssistantMessageParamSchema = z
  .object({
    role: z.enum(["assistant"]),
    content: z.string().nullable().optional(),
    name: z.string().optional(),
    tool_calls: z.array(ToolCallSchema).optional(),
    function_call: z
      .object({
        arguments: z.string(),
        name: z.string(),
      })
      .optional(),
  })
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

const ToolMessageParamSchema = z
  .object({
    role: z.enum(["tool"]),
    content: z.string(),
    tool_call_id: z.string(),
  })
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

const FunctionMessageParamSchema = z
  .object({
    role: z.enum(["function"]),
    content: z.string(),
    name: z.string(),
  })
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);

export const MessageParamSchema = z
  .union([
    SystemMessageParamSchema,
    UserMessageParamSchema,
    AssistantMessageParamSchema,
    ToolMessageParamSchema,
    FunctionMessageParamSchema,
  ])
  .describe(`https://docs.perplexity.ai/api-reference/chat-completions`);
