import Head from "next/head";
import Link from "next/link";
import { useState } from "react";
import { apiRequest } from "../lib/api";
export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === "loading") return;
    setStatus("loading");
    setMessage("");

    try {
      // 204 on success, even when the account does not exist.
      await apiRequest("/v1/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
      setStatus("success");
      setMessage("Please check your email for the reset link.");
    } catch (error) {
      setStatus("error");
      setMessage("Something went wrong. Please try again.");
    }
  };

  return (
    <>
      <Head>
        <title>Forgot Password | Visit Zimbabwe</title>
        <meta name="description" content="Reset the password for your Visit Zimbabwe account." />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" href="/favicon.png" />
      </Head>
      <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-neutral-800">
        <div className="mt-7 border max-w-md border-gray-200 rounded-xl shadow-sm dark:bg-neutral-900 dark:border-neutral-700">
          <div className="p-4 sm:p-7">
            <Link
              href="/"
              className="mb-4 inline-flex items-center text-sm font-medium text-yellow-500 hover:underline"
            >
              ← Back to Visit Zimbabwe
            </Link>
            <div className="text-center">
              <h1 className="block text-2xl font-bold text-gray-800 dark:text-white">
                Forgot password?
              </h1>
              <p className="mt-2 text-sm text-gray-600 dark:text-neutral-400">
                Remember your password?
                <Link href="/login" className="text-yellow-600 decoration-2 pl-2 hover:underline focus:outline-none focus:underline font-medium dark:text-yellow-500">
                    Sign in here
                  </Link>
              </p>
            </div>

            <div className="mt-5">
              <form onSubmit={handleSubmit}>
                <div className="grid gap-y-4">
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm mb-2 dark:text-white"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="py-3 px-4 block w-full border-gray-200 rounded-lg text-sm focus:border-yellow-500 focus:ring-yellow-500 disabled:opacity-50 disabled:pointer-events-none dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-400 dark:placeholder-neutral-500 dark:focus:ring-neutral-600"
                        required
                        aria-describedby="email-error"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={status === "loading"}
                    className="w-full py-3 px-4 inline-flex justify-center items-center gap-x-2 text-sm font-medium rounded-lg border border-transparent bg-yellow-500 text-black hover:bg-yellow-400 focus:outline-none focus:bg-yellow-400 disabled:opacity-60 disabled:pointer-events-none"
                  >
                    {status === "loading" ? "Sending…" : "Reset password"}
                  </button>
                </div>
              </form>
              <p
                role="status"
                aria-live="polite"
                className={`mt-4 text-center text-sm ${
                  status === "error" ? "text-red-400" : "text-green-400"
                }`}
              >
                {message}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
