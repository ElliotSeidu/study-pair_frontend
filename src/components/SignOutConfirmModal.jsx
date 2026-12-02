import { LogOut } from "lucide-react";
import Dialog from "./ui/Dialog";

export default function SignOutConfirmModal({ isOpen, onClose, onConfirm }) {
  if (!isOpen) return null;

  return (
    <Dialog title="Sign out of StudyPair?" onClose={onClose}>
      <p className="text-ink-2">
        You will need to sign back in with your KNUST student email to view your study sessions and notifications.
      </p>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className="btn btn-secondary" autoFocus>Cancel</button>
        <button type="button" onClick={onConfirm} className="btn btn-danger">
          <LogOut aria-hidden="true" /> Yes, sign out
        </button>
      </div>
    </Dialog>
  );
}
