export const TARGET_LABELS = ['paper review', 'it news'];

export const LABEL_TO_CATEGORY = {
  'paper review': 'Paper Review',
  'it news': 'IT News',
};

export const REQUIRED_SECTIONS = {
  'paper review': [
    'Background',
    'Motivation',
    'Main Idea',
    'Experimental Results',
    'Summary',
    'Reference',
  ],
  'it news': ['Background', 'Why It Matters', 'What Happened', 'Impact', 'Summary', 'Reference'],
};

export const ALLOWED_MDX_COMPONENTS = ['Callout', 'ImageCaption', 'Mermaid', 'PlantUML'];

export const LIVE_AI_GATES = {
  APPROVED_AI_PROVIDER: 'openai',
  ALLOW_LIVE_AI_PROVIDER: 'true',
};

export const DEFAULT_OPENAI_MODEL = 'gpt-5';
