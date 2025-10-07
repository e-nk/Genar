import Image from "next/image";

export default function Home() {
  return (
    <div className="min-h-screen bg-school-primary-white flex items-center justify-center p-6">
      <div className="text-center flex flex-col items-center gap-8 max-w-xl">
        <Image
          src="/logo.png"
          alt="EskolHub Logo"
          width={150}
          height={150}
          className="w-40 h-auto"
          priority
        />
        <h1 className="text-3xl sm:text-4xl font-garamond font-semibold text-school-primary-violet">
          We're launching soon!
        </h1>
        <p className="text-school-primary-black text-base sm:text-lg">
          Our website is under construction. If you have any queries, feel free to contact us at
          <br />
          <a
            href="mailto:eskolhub@gmail.com"
            className="text-school-primary-murrey font-medium underline hover:text-school-primary-blue"
          >
            eskolhub@gmail.com
          </a>
        </p>
      </div>
    </div>
  );
}
