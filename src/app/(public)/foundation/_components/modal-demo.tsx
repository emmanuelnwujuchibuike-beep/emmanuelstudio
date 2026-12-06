"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { Modal } from "@/components/ui/modal";

export function ModalDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open modal
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Confirm proposal"
        description="Native dialog: focus is trapped, Escape and backdrop click close it."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Confirm</Button>
          </>
        }
      >
        <p className="type-body text-ink-secondary">
          Modals are reserved for decisions that need full attention — confirmations, short
          forms, previews. Prefer inline UI everywhere else.
        </p>
      </Modal>
    </>
  );
}
