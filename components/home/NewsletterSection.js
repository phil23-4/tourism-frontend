import { motion } from 'framer-motion';
import NewsletterForm from '../common/NewsletterForm';

export default function NewsletterSection() {
  return (
    <section className="py-20 bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto text-center"
        >
          <h2 className="text-4xl font-bold text-white mb-4">
            Stay Updated with Travel Tips
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            Subscribe to our newsletter for exclusive travel guides and special
            offers
          </p>

          <NewsletterForm variant="section" source="homepage" />
        </motion.div>
      </div>
    </section>
  );
}
