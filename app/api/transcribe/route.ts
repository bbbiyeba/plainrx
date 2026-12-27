import { transcribeRequest } from "@/lib/schema";
import { transcribe } from "@/lib/server/ai";
import { post } from "@/lib/server/http";

export const maxDuration = 300;

export const POST = post("transcribe", transcribeRequest, 4_000_000, ({ mediaType, data }) => transcribe(mediaType, data));
