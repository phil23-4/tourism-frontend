import Head from "next/head";
import Layout from "../components/common/Layout/layout";
import Hero from "../components/common/Hero/hero";

export default function Home() {
  return (
    <Layout>
      <main>
        <Hero />
      </main>
    </Layout>
  );
}
