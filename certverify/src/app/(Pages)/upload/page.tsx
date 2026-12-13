import Providers from "@/app/providers";
import CertificateUpload from "@/features/upload/CertificateUpload";

export default function UploadPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-margin-mobile py-10">
      <Providers>
        <CertificateUpload />
      </Providers>
    </main>
  );
}