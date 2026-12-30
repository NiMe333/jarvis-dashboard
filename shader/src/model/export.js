import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { createReactor } from "./reactor.js";
import { disposeModel } from "./mesh.js";

// Export the neutral pose. Named meshes retain their signed periods in glTF extras.
export async function exportReactor(settings, selection) {
  const model = createReactor(settings, selection);
  model.scale.setScalar(.001);
  try {
    return await new GLTFExporter().parseAsync(model,{binary:true});
  } finally {
    disposeModel(model);
  }
}
