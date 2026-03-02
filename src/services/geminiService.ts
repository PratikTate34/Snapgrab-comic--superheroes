import { GoogleGenAI } from "@google/genai";

export async function transformToComic(base64Image: string, hero: 'Batman' | 'Superman'): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const heroName = hero === 'Batman' ? 'Batman' : 'Superman';
  
  const prompt = `
    ACT AS A PROFESSIONAL COMIC BOOK ARTIST.
    TASK: Transform the person in the attached photo into the superhero ${heroName}.
    CRITICAL REQUIREMENT: 
    - THE PERSON'S FACE MUST BE 100% VISIBLE AND UNCOVERED.
    - DO NOT ADD A MASK. DO NOT ADD A COWL. DO NOT ADD A HOOD.
    - The ${heroName} costume should only go up to the neck.
    - Keep the person's exact facial features, hair, and facial hair (beard/moustache) from the photo.
    COMIC LAYOUT:
    - Create a vertical 3-panel comic page.
    - Top Panel: ${heroName} in a natural, heroic standing pose, looking towards the horizon with a confident expression.
    - Middle Panel: A candid action shot. For Batman: Perched on a gothic ledge. For Superman: Mid-flight or landing gracefully.
    - Bottom Panel: Split into two. Left side: ${heroName} in a relaxed but powerful stance. Right side: ${heroName} walking confidently towards the viewer.
    STYLE:
    - Classic American comic book style.
    - Bold black ink outlines and vibrant colors.
    - Dynamic background with radial lines and halftone dots.
    - Corporate IT theme: Include subtle floating icons like </>, {}, Cloud, and AI symbols.
    - Add comic speech bubbles and text elements exactly as follows: 
      - Panel 1 (Top/Left): "MISSION ACCOMPLISHED!" and "READY TO DEPLOY SUCCESS!"
      - Panel 2 (Middle): "SCALING TO THE CLOUD!"
      - Panel 3 (Bottom/Right): Large bold text "IT CHAMPION TEAM!" at the top, and a label "CORPORATE HEROES" at the bottom.
    COSTUME DETAILS:
    - Use the authentic ${heroName} suit (dark grey/black tactical suit with bat emblem for Batman, blue suit with red cape and 'S' shield for Superman).
    - For Batman: Include the iconic utility belt and flowing black cape.
    - The suit must be high-quality and detailed.
    OUTPUT: One high-resolution vertical comic page.
  `;

  const generateImage = async (attempt: number = 1): Promise<string> => {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Image.split(',')[1],
                mimeType: 'image/jpeg',
              },
            },
            {
              text: prompt,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "3:4",
            imageSize: "1K"
          }
        }
      });

      const candidate = response.candidates?.[0];
      if (!candidate || !candidate.content || !candidate.content.parts) {
        const finishReason = candidate?.finishReason;
        if (finishReason === 'SAFETY') {
          throw new Error("SAFETY_FILTER");
        }
        // If it's a transient error and we have retries left
        if (attempt < 8) {
          const jitter = Math.random() * 2000;
          const delay = Math.pow(1.5, attempt) * 2000 + jitter;
          console.warn(`Attempt ${attempt} failed with reason: ${finishReason}. Retrying in ${Math.round(delay/1000)}s...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return generateImage(attempt + 1);
        }
        throw new Error("SERVICE_BUSY");
      }

      const parts = candidate.content.parts;
      for (const part of parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      
      const textPart = parts.find(p => p.text);
      if (textPart) {
        throw new Error(`REFUSAL: ${textPart.text}`);
      }

      throw new Error("NO_DATA");
    } catch (error: any) {
      if (attempt < 8 && error.message !== "SAFETY_FILTER" && !error.message?.startsWith("REFUSAL")) {
        const jitter = Math.random() * 2000;
        const delay = Math.pow(1.5, attempt) * 2000 + jitter;
        console.warn(`Attempt ${attempt} encountered an error. Retrying in ${Math.round(delay/1000)}s...`, error);
        await new Promise(resolve => setTimeout(resolve, delay));
        return generateImage(attempt + 1);
      }
      throw error;
    }
  };

  try {
    return await generateImage();
  } catch (error: any) {
    console.error("Error generating comic:", error);
    if (error.message === "SAFETY_FILTER") {
      throw new Error("The AI could not generate the image due to safety filters. Please try a different pose or lighting.");
    }
    if (error.message?.startsWith("REFUSAL:")) {
      throw new Error(error.message.replace("REFUSAL: ", ""));
    }
    throw new Error("The AI service is currently extremely busy. We tried 8 times but couldn't get through. Please wait about 60 seconds and try clicking 'Transform Now' again. Your photo is still saved!");
  }
}
