import { RouteId } from "@shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import {
  InteractionModel,
  McpToolCallModel,
  OrganizationModel,
} from "@/models";
import {
  ApiError,
  constructResponseSchema,
  PublicAppearanceSchema,
  SelectOrganizationSchema,
  UpdateOrganizationSchema,
} from "@/types";

const ALLOWED_LOGO_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/svg+xml",
  "image/webp",
] as const;

const DATA_URI_REGEX = /^data:(image\/[a-z+]+);base64,(.+)$/;

/**
 * Maximum logo file size in bytes (2MB).
 * Base64 encoding increases size by ~33%, so the encoded string limit
 * is approximately 2.66MB.
 */
const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;
const MAX_BASE64_LENGTH = Math.ceil(MAX_LOGO_SIZE_BYTES * (4 / 3));

const organizationRoutes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.get(
    "/api/organization",
    {
      schema: {
        operationId: RouteId.GetOrganization,
        description: "Get organization details",
        tags: ["Organization"],
        response: constructResponseSchema(SelectOrganizationSchema),
      },
    },
    async ({ organizationId }, reply) => {
      const organization = await OrganizationModel.getById(organizationId);

      if (!organization) {
        throw new ApiError(404, "Organization not found");
      }

      return reply.send(organization);
    },
  );

  fastify.patch(
    "/api/organization",
    {
      schema: {
        operationId: RouteId.UpdateOrganization,
        description: "Update organization details",
        tags: ["Organization"],
        body: UpdateOrganizationSchema.partial(),
        response: constructResponseSchema(SelectOrganizationSchema),
      },
    },
    async ({ organizationId, body }, reply) => {
      if ("logo" in body && body.logo !== null && body.logo !== undefined) {
        validateOrganizationLogo(body.logo);
      }

      const organization = await OrganizationModel.patch(organizationId, body);

      if (!organization) {
        throw new ApiError(404, "Organization not found");
      }

      return reply.send(organization);
    },
  );

  fastify.get(
    "/api/organization/onboarding-status",
    {
      schema: {
        operationId: RouteId.GetOnboardingStatus,
        description: "Check if organization onboarding is complete",
        tags: ["Organization"],
        response: constructResponseSchema(
          z.object({
            hasLlmProxyLogs: z.boolean(),
            hasMcpGatewayLogs: z.boolean(),
          }),
        ),
      },
    },
    async (_request, reply) => {
      // Check if onboarding is complete by checking if there are any logs
      const interactionCount = await InteractionModel.getCount();
      const mcpToolCallCount = await McpToolCallModel.getCount();

      return reply.send({
        hasLlmProxyLogs: interactionCount > 0,
        hasMcpGatewayLogs: mcpToolCallCount > 0,
      });
    },
  );

  fastify.get(
    "/api/organization/appearance",
    {
      schema: {
        operationId: RouteId.GetPublicAppearance,
        description:
          "Get public appearance settings (theme, logo, font) for unauthenticated pages",
        tags: ["Organization"],
        response: constructResponseSchema(PublicAppearanceSchema),
      },
    },
    async (_request, reply) => {
      return reply.send(await OrganizationModel.getPublicAppearance());
    },
  );
};

export default organizationRoutes;

/**
 * Validates that a logo string is a valid Base64-encoded image data URI.
 *
 * Checks:
 * 1. Data URI format: `data:<mime>;base64,<data>`
 * 2. MIME type is an allowed image type (PNG, JPEG, GIF, SVG+XML, WebP)
 * 3. Base64 content is valid (proper characters and padding)
 * 4. Decoded file size does not exceed 2MB
 */
function validateOrganizationLogo(logo: string): void {
  const match = DATA_URI_REGEX.exec(logo);

  if (!match) {
    throw new ApiError(
      400,
      "Invalid logo format. Must be a Base64-encoded data URI (e.g., data:image/png;base64,...)",
    );
  }

  const mimeType = match[1];
  const base64Data = match[2];

  if (
    !ALLOWED_LOGO_MIME_TYPES.includes(
      mimeType as (typeof ALLOWED_LOGO_MIME_TYPES)[number],
    )
  ) {
    throw new ApiError(
      400,
      `Unsupported logo image type: ${mimeType}. Allowed types: ${ALLOWED_LOGO_MIME_TYPES.join(", ")}`,
    );
  }

  // Validate Base64 encoding: must contain only valid characters and proper padding
  const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
  if (!base64Regex.test(base64Data)) {
    throw new ApiError(400, "Invalid Base64 encoding in logo data");
  }

  // Validate file size: Base64 string length maps to decoded bytes
  // Every 4 Base64 chars = 3 bytes, minus padding
  if (base64Data.length > MAX_BASE64_LENGTH) {
    throw new ApiError(400, "Logo file size must not exceed 2MB");
  }
}
