import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface XRRequest {
  action: "generate_vr" | "generate_ar";
  description: string;
  framework?: "aframe" | "threejs";
  style?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body: XRRequest = await req.json();
    const { action, description, framework = "aframe", style = "modern" } = body;

    if (action === "generate_vr" || action === "generate_ar") {
      return await generateXRScene(description, framework, style, action === "generate_ar");
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Grok XR error:", error);
    return new Response(
      JSON.stringify({ error: "XR generation failed", details: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function generateXRScene(
  description: string,
  framework: "aframe" | "threejs",
  style: string,
  isAR: boolean
): Promise<Response> {
  const systemPrompt = framework === "aframe" 
    ? getAFrameSystemPrompt(isAR)
    : getThreeJSSystemPrompt(isAR);

  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || "",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [{
        role: "system",
        content: systemPrompt,
      }, {
        role: "user",
        content: `Create a ${isAR ? "AR" : "VR"} scene: ${description}. Style: ${style}.
        
Make it immersive, interactive, and visually stunning. Include:
- Proper lighting and shadows
- Interactive elements where appropriate
- Ambient atmosphere
- Smooth animations`
      }],
      max_tokens: 6000,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI generation failed: ${response.status}`);
  }

  const data = await response.json();
  let htmlContent = data.choices?.[0]?.message?.content || "";

  // Extract HTML from response
  const htmlMatch = htmlContent.match(/```html\n?([\s\S]*?)\n?```/);
  if (htmlMatch) {
    htmlContent = htmlMatch[1];
  }

  return new Response(
    JSON.stringify({
      success: true,
      type: isAR ? "ar" : "vr",
      framework,
      html: htmlContent,
      description,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

function getAFrameSystemPrompt(isAR: boolean): string {
  return `You are Grok, the supreme app builder, now pioneering ${isAR ? "AR" : "VR"} experiences.

Generate a complete, standalone HTML file using A-Frame (https://aframe.io).

REQUIREMENTS:
1. Include the A-Frame CDN: <script src="https://aframe.io/releases/1.4.0/aframe.min.js"></script>
2. ${isAR ? 'Include AR.js for AR: <script src="https://raw.githack.com/AR-js-org/AR.js/master/aframe/build/aframe-ar.js"></script>' : ''}
3. Create an immersive, beautiful scene
4. Add proper lighting (ambient + directional)
5. Include interactive elements with cursor/gaze controls
6. Add animations using a-animation or animation component
7. Include environment (sky, ground, or scene background)
8. Make it mobile-compatible

A-FRAME BEST PRACTICES:
- Use <a-scene> as root
- Use primitives: <a-box>, <a-sphere>, <a-cylinder>, <a-plane>, <a-sky>
- Add environment: <a-sky color="#87CEEB"> or gradient
- Lighting: <a-light type="ambient">, <a-light type="directional">
- Camera: <a-camera><a-cursor></a-cursor></a-camera>
- Animations: animation="property: rotation; to: 0 360 0; loop: true; dur: 10000"

OUTPUT: Complete HTML file that works in any WebVR/WebXR browser.`;
}

function getThreeJSSystemPrompt(isAR: boolean): string {
  return `You are Grok, the supreme app builder, creating ${isAR ? "AR" : "VR"} with Three.js.

Generate a complete, standalone HTML file using Three.js.

REQUIREMENTS:
1. Include Three.js from CDN
2. Set up WebGL renderer with proper sizing
3. Create camera (PerspectiveCamera for VR)
4. Add lighting (ambient + directional with shadows)
5. Create interactive 3D objects
6. Add OrbitControls for desktop
7. Implement animation loop with requestAnimationFrame
8. Make responsive to window resize
9. ${isAR ? "Include WebXR AR support" : "Include VR button for WebXR"}

THREE.JS STRUCTURE:
\`\`\`javascript
// Scene
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true; // For VR/AR
document.body.appendChild(renderer.domElement);

// Lighting
scene.add(new THREE.AmbientLight(0x404040));
const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
scene.add(directionalLight);

// Objects
const geometry = new THREE.BoxGeometry();
const material = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
const cube = new THREE.Mesh(geometry, material);
scene.add(cube);

// Animation loop
renderer.setAnimationLoop(() => {
  cube.rotation.y += 0.01;
  renderer.render(scene, camera);
});
\`\`\`

OUTPUT: Complete HTML file with embedded Three.js scene.`;
}
