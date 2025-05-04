import Layout from "../components/common/Layout/layout";
import { motion } from "framer-motion";

export default function Operators() {
    return (
        <Layout isTransparent>
            <motion.div key={1}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 * 0.2 }}
                className="group relative overflow-hidden mt-24">
                <h1 className="text-gray-100 text-2xl lg:text-9xl p-12 mx-auto">Page under Construction</h1>
            </motion.div>
        </Layout>)

}