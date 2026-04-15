'use server';
/**
 * @fileOverview An AI agent that analyzes note content and suggests relevant tags.
 *
 * - suggestTags - A function that handles the tag suggestion process.
 * - SuggestTagsInput - The input type for the suggestTags function.
 * - SuggestTagsOutput - The return type for the suggestTags function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestTagsInputSchema = z.object({
  content: z.string().describe("The content of the note for which to suggest tags.")
});
export type SuggestTagsInput = z.infer<typeof SuggestTagsInputSchema>;

const SuggestTagsOutputSchema = z.array(
  z.string().describe("A relevant tag for the note content.")
)
  .min(3, "At least 3 tags must be suggested.")
  .max(5, "No more than 5 tags can be suggested.")
  .describe("An array of 3 to 5 relevant tags for the note content.");
export type SuggestTagsOutput = z.infer<typeof SuggestTagsOutputSchema>;

export async function suggestTags(input: SuggestTagsInput): Promise<SuggestTagsOutput> {
  return suggestTagsFlow(input);
}

const suggestTagsPrompt = ai.definePrompt({
  name: 'suggestTagsPrompt',
  input: {schema: SuggestTagsInputSchema},
  output: {schema: SuggestTagsOutputSchema},
  prompt: `You are an AI assistant specialized in generating concise and relevant tags for note content.
Analyze the following note content and suggest between 3 and 5 relevant tags.
The tags should be single words or short phrases, lowercase, and relevant to the main topics discussed in the note.
Return only a JSON array of strings, where each string is a suggested tag. Do not include any other text or formatting.

Note Content:
{{{content}}}`,
});

const suggestTagsFlow = ai.defineFlow(
  {
    name: 'suggestTagsFlow',
    inputSchema: SuggestTagsInputSchema,
    outputSchema: SuggestTagsOutputSchema,
  },
  async (input) => {
    const {output} = await suggestTagsPrompt(input);
    if (!output) {
      throw new Error('No tags were suggested or the output format was incorrect.');
    }
    return output;
  }
);
