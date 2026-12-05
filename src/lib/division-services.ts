/** The company's services under its two divisions (display lists; each links to the most relevant indexable service page). */
export interface DivisionServices { slug: "computer-vision" | "cad-bim" | "ai-development"; name: string; short: string; landing: string; items: [name: string, href: string][] }
export const DIVISION_SERVICES: DivisionServices[] = [
  { slug: "computer-vision", name: "Computer Vision", short: "Computer Vision", landing: "/computer-vision-development", items: [
    ["Computer Vision Software Development", "/computer-vision-development"], 
    ["CCTV Analytics", "/cctv-analytics"], ["ANPR Software Development", "/anpr-software"], ["Object Detection and Tracking", "/computer-vision-development"], ["Video Analytics", "/cctv-analytics"],
    ["Industrial Inspection", "/computer-vision-development"], ["Medical Imaging Software", "/medical-imaging-ai"], ["Sports Analytics", "/sports-analytics"], ["Image Processing", "/computer-vision-development"], ["Point Cloud Development", "/services/point-cloud-development"], ["3D Reconstruction Software Development", "/services/3d-reconstruction-software-development"], ["3D Reconstruction Software", "/3d-reconstruction"], ["Photogrammetry Applications", "/3d-reconstruction"],
  ] },
  { slug: "cad-bim", name: "CAD/BIM Development", short: "CAD/BIM", landing: "/cad-bim-development", items: [
    ["Custom CAD Software Development", "/cad-bim-development"], ["Revit Plugin Development", "/cad-bim-development"], ["AutoCAD Plugin Development", "/cad-bim-development"], ["BIM Software Development", "/cad-bim-development"],
    ["CAD Automation", "/cad-bim-development"], ["Point Cloud to CAD/BIM Conversion", "/cad-bim-development"], ["Scan-to-BIM", "/cad-bim-development"],
    ["Revit MCP Integration", "/services/revit-mcp-integration"], ["AutoCAD and Civil 3D MCP Integration", "/services/autocad-civil3d-mcp-integration"], ["AI-Powered BIM Automation", "/services/ai-powered-bim-automation"], ["SketchUp Extension Development", "/services/sketchup-extension-development"], ["Engineering Software", "/cad-bim-development"], ["3D Modeling and Visualization", "/3d-reconstruction"],
  ] },
  { slug: "ai-development", name: "AI Development", short: "AI Development", landing: "/ai-development", items: [
    ["Machine Learning Development", "/services/machine-learning-development"], ["Deep Learning Development", "/services/deep-learning-development"], ["Generative AI and LLM Applications", "/services/generative-ai-development"],
    ["AI Chatbots and Virtual Assistants", "/services/ai-chatbot-development"], ["Document Q&A and Knowledge Search", "/services/document-qa-development"], ["AI Agent Development", "/services/ai-agent-development"], ["AI Automation", "/services/ai-automation-for-business"],
  ] },
];
