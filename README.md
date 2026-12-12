# Visit Zimbabwe Tourism Platform

A modern, responsive web application showcasing Zimbabwe's tourism offerings, built with Next.js and Tailwind CSS.

![Visit Zimbabwe Preview](public/preview.png)

## Features

### Core Features
- 🌅 Dynamic hero section with video/image carousel
- 🎯 Interactive experience showcase
- 🗺️ Comprehensive tour and destination guides
- 🔍 Advanced search and filtering system
- 📍 Location-based attraction discovery
- 🎨 Modern, responsive design system
- ⚡ Server-side rendering for optimal performance
- 🔐 Authentication system

### Key Sections
- Destinations & Attractions
- Tour Packages
- Cultural Experiences
- Practical Information
- Travel Tips & Guides
- Visa Information
- Weather Guide
- Investment Opportunities

## Tech Stack

### Frontend
- **Framework:** Next.js 13+
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion
- **Icons:** Heroicons
- **Media:** Cloudinary
- **State Management:** React Hooks
- **Forms:** React Hook Form

### Development Tools
- **Package Manager:** npm/yarn
- **Code Quality:** ESLint, Prettier
- **Version Control:** Git
- **IDE:** Visual Studio Code

## Getting Started

1. Clone the repository:
```bash
git clone https://github.com/yourusername/tourism-frontend.git
cd tourism-frontend
```

2. Install dependencies:
```bash
npm install
# or
yarn install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

4. Start the development server:
```bash
npm run dev
# or
yarn dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
tourism-frontend/
├── components/
│   ├── common/
│   │   ├── Layout/
│   │   ├── Navbar/
│   │   └── SocialIcons/
│   ├── home/
│   │   ├── HeroCarousel/
│   │   ├── ExperienceSection/
│   │   └── PopularDestinations/
│   └── tours/
├── pages/
│   ├── api/
│   ├── tours/
│   └── destinations/
├── public/
│   ├── images/
│   └── videos/
├── styles/
├── lib/
└── utils/
```

## Key Components

### HeroCarousel
- Dynamic hero section with video/image slideshow
- Smooth transitions and animations
- Mobile-responsive design

### ExperienceSection 
- Interactive tour experiences showcase
- Hover animations
- Image/video carousel

### Navigation
- Responsive navbar with dropdown menus
- Mobile-friendly navigation

## Authentication

The platform includes:
- User registration and login
- Password reset functionality
- JWT-based authentication
- Secure session management

## Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## Environment Variables

```env
# API origin only — do NOT include /v1 (request paths already add it)
NEXT_PUBLIC_API_URL=https://api-tourism.onrender.com
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
```

`NEXT_PUBLIC_API_URL` is inlined into the build, so it must be set before
`next build` runs (on Vercel: Project → Settings → Environment Variables, then
redeploy). The code defends against the common `/v1` or `/api/v1` suffix
mistake by trimming it and logging a warning at build time, but the clean value
above is what should be configured.

## License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details.

## Acknowledgments

- Zimbabwe Tourism Authority for content references
- [Next.js](https://nextjs.org/) team for the amazing framework
- [Tailwind CSS](https://tailwindcss.com/) for the utility-first CSS framework
- [Framer Motion](https://www.framer.com/motion/) for smooth animations
