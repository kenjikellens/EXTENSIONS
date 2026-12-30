/**
 * Converts MediaPipe FaceLandmarker results into unified face objects with annotations, pose angles, and blink scores.
 */
export class MediaPipeFaceConverter {
  static MESH_ANNOTATIONS = {
    silhouette: [
      10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
      397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
      172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
    ],
    lipsUpperOuter: [185, 40, 39, 37, 0, 267, 269, 270, 409],
    lipsLowerOuter: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291],
    leftEyebrowUpper: [383, 300, 293, 334, 296, 336, 285, 417],
    leftEyebrowLower: [265, 353, 276, 283, 282, 295],
    rightEyebrowUpper: [156, 70, 63, 105, 66, 107, 55, 193],
    rightEyebrowLower: [35, 124, 46, 53, 52, 65],
    leftEyeUpper0: [466, 388, 387, 386, 385, 384, 398],
    leftEyeLower0: [263, 249, 390, 373, 374, 380, 381, 382, 362],
    leftEyeUpper1: [467, 260, 259, 257, 258, 286, 414],
    leftEyeLower1: [359, 255, 339, 254, 253, 252, 256, 341, 463],
    leftEyeUpper2: [342, 445, 444, 443, 442, 441, 413],
    leftEyeLower2: [446, 261, 448, 449, 450, 451, 452, 453, 464],
    leftEyeLower3: [372, 340, 346, 347, 348, 349, 350, 357, 465],
    leftEyeIris: [473, 474, 475, 476, 477],
    rightEyeUpper0: [246, 161, 160, 159, 158, 157, 173],
    rightEyeLower0: [33, 7, 163, 144, 145, 153, 154, 155, 133],
    rightEyeUpper1: [247, 30, 29, 27, 28, 56, 190],
    rightEyeLower1: [130, 25, 110, 24, 23, 22, 26, 112, 243],
    rightEyeUpper2: [113, 225, 224, 223, 222, 221, 189],
    rightEyeLower2: [226, 31, 228, 229, 230, 231, 232, 233, 244],
    rightEyeLower3: [143, 111, 117, 118, 119, 120, 121, 128, 245],
    rightEyeIris: [468, 469, 470, 471, 472],
    noseTip: [1],
    noseBottom: [2],
  };

  /**
   * Transforms a FaceLandmarkerResult output into an array of FaceResult-compatible face records.
   * Preserves pixel coordinates, semantic eye/iris annotations, Euler angles, and blink blendshapes.
   */
  static fromResult(result, frameWidth, frameHeight) {
    const landmarksList = result?.faceLandmarks;
    if (!Array.isArray(landmarksList) || !landmarksList.length || !frameWidth || !frameHeight) {
      return [];
    }

    const blendshapesList = result?.faceBlendshapes ?? [];
    const matricesList = result?.facialTransformationMatrixes ?? [];

    return landmarksList.map((rawLandmarks, idx) => {
      const mesh = rawLandmarks.map((pt) => [
        pt.x * frameWidth,
        pt.y * frameHeight,
        (pt.z ?? 0) * frameWidth,
      ]);

      const annotations = {};
      for (const [key, indices] of Object.entries(MediaPipeFaceConverter.MESH_ANNOTATIONS)) {
        annotations[key] = indices.map((meshIdx) => mesh[meshIdx]).filter(Boolean);
      }

      const box = MediaPipeFaceConverter.computeBoundingBox(mesh, frameWidth, frameHeight);
      const matrixData = matricesList[idx]?.data;
      const angle = matrixData
        ? MediaPipeFaceConverter.extractEulerAngles(matrixData)
        : MediaPipeFaceConverter.estimateAnglesFromMesh(mesh);
      const eyeBlink = MediaPipeFaceConverter.extractEyeBlinkScores(blendshapesList[idx]?.categories);

      return {
        id: idx,
        score: 0.99,
        boxScore: 0.99,
        faceScore: 0.99,
        box,
        mesh,
        annotations,
        rotation: { angle },
        eyeBlink,
        gender: 'unknown',
        genderScore: 0,
      };
    });
  }

  /**
   * Computes pixel [x, y, width, height] bounding box clamped inside frame bounds from mesh points.
   * Used for face gender crop extraction and debug overlay rendering.
   */
  static computeBoundingBox(mesh, frameWidth, frameHeight) {
    let minX = frameWidth;
    let minY = frameHeight;
    let maxX = 0;
    let maxY = 0;
    for (const [px, py] of mesh) {
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
    const clampedX = Math.max(0, Math.floor(minX));
    const clampedY = Math.max(0, Math.floor(minY));
    const width = Math.max(1, Math.min(frameWidth - clampedX, Math.ceil(maxX - clampedX)));
    const height = Math.max(1, Math.min(frameHeight - clampedY, Math.ceil(maxY - clampedY)));
    return [clampedX, clampedY, width, height];
  }

  /**
   * Extracts yaw, pitch, and roll Euler angles in radians from MediaPipe's 4x4 column-major pose matrix.
   * Provides true 3D orientation even under combined side turns and head tilts.
   */
  static extractEulerAngles(matrixData) {
    const r00 = matrixData[0] ?? 1;
    const r10 = matrixData[1] ?? 0;
    const r20 = matrixData[2] ?? 0;
    const r21 = matrixData[6] ?? 0;
    const r22 = matrixData[10] ?? 1;

    const pitch = Math.atan2(r21, r22);
    const yaw = Math.atan2(-r20, Math.hypot(r00, r10));
    // MediaPipe's transform has Y up, whereas the canvas and mesh have Y down.
    const roll = Math.atan2(-r10, r00);
    return {
      pitch: Number.isFinite(pitch) ? pitch : 0,
      yaw: Number.isFinite(yaw) ? yaw : 0,
      roll: Number.isFinite(roll) ? roll : 0,
    };
  }

  /**
   * Estimates fallback roll and yaw angles directly from outer eye corner landmarks when 3D matrix is absent.
   * Ensures eye orientation remains robust if transformation matrix output is disabled.
   */
  static estimateAnglesFromMesh(mesh) {
    const leftOuter = mesh[263];
    const rightOuter = mesh[33];
    if (!leftOuter || !rightOuter) return { pitch: 0, yaw: 0, roll: 0 };
    const dx = leftOuter[0] - rightOuter[0];
    const dy = leftOuter[1] - rightOuter[1];
    const dz = (leftOuter[2] ?? 0) - (rightOuter[2] ?? 0);
    return {
      pitch: 0,
      yaw: Math.atan2(dz, Math.max(1, Math.hypot(dx, dy))),
      roll: Math.atan2(dy, dx),
    };
  }

  /**
   * Reads neural eyeBlinkLeft and eyeBlinkRight blendshape probabilities in [0, 1].
   * Used by IrisMaskGeometry to skip occluded or blinking eyes cleanly.
   */
  static extractEyeBlinkScores(categories) {
    if (!Array.isArray(categories)) return { left: 0, right: 0 };
    let left = 0;
    let right = 0;
    for (const item of categories) {
      if (item?.categoryName === 'eyeBlinkLeft') left = Number(item.score ?? 0);
      else if (item?.categoryName === 'eyeBlinkRight') right = Number(item.score ?? 0);
    }
    return { left, right };
  }
}
