import { SignIn } from "@clerk/nextjs";

import { AuthShell } from "@/components/auth/auth-shell";

const appearance = {
  variables: {
    colorPrimary: "#7135a8",
    colorBackground: "#ffffff",
    colorText: "#21182b",
    colorTextSecondary: "#766d80",
    borderRadius: "0.875rem",
  },
  elements: {
    rootBox: "w-full",
    card: "w-full border-0 shadow-none p-4 sm:p-5",
    header: "space-y-1",
    headerTitle: "text-xl font-semibold tracking-tight text-[#21182b]",
    headerSubtitle: "text-sm text-[#766d80]",
    main: "gap-3",
    socialButtons: "gap-2",
    socialButtonsBlockButton:
      "h-10 border-[#e8e1ed] text-[#392c45] hover:bg-[#faf7fc]",
    dividerRow: "my-1",
    form: "gap-3",
    formFieldRow: "gap-1",
    formFieldLabel: "text-sm font-medium text-[#392c45]",
    formFieldInput: "h-10 border-[#e8e1ed] focus:border-[#7135a8]",
    formButtonPrimary: "h-10 bg-[#7135a8] font-semibold hover:bg-[#5e288f]",
    footer: "pt-1",
    footerActionLink: "font-semibold text-[#7135a8] hover:text-[#54217f]",
  },
};

export default function Page() {
  return (
    <AuthShell subtitle="Welcome back. Your next meaningful connection could be just around the corner.">
      <SignIn appearance={appearance} />
    </AuthShell>
  );
}
