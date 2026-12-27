"use client";

import { useState } from "react";
import { deletePlan } from "@/lib/storage";

export function DeleteSaved() {
  const [deleted, setDeleted] = useState(false);
  return (
    <div>
      <button
        type="button"
        className="button secondary"
        onClick={() => {
          deletePlan();
          setDeleted(true);
        }}
      >
        Delete my saved plan
      </button>
      <p role="status">{deleted ? "Done. There is no plan saved on this device." : ""}</p>
    </div>
  );
}
