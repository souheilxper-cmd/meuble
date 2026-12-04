# Maison Made Wood And Wonder

Build a modern, luxury furniture and interior woodwork e-commerce web application ("Vente de Meubles") along with a comprehensive Admin Dashboard. Use the attached reference image strictly for the visual aesthetic, color palette, typography, card styling, and layout structure, adapting all content and imagery to custom furniture and interior design.

### 1. Design System & Aesthetic (Based on Reference Image):

- **Color Palette:** Warm off-white/cream background (`#F7F5F0`), soft beige/stone surface cards (`#EFECE6`), warm terracotta/cognac brown primary accents (`#9C6644`), deep charcoal/espresso text (`#1E1C1A`), and subtle muted borders (`#E2DDD5`).
- **Typography:** Bold, clean condensed sans-serif for main hero headlines (matching the strong editorial feel of the reference), paired with a clean geometric sans-serif for navigation, product cards, and UI elements.
- **UI Details:** Rounded corners on cards and containers (`16px` to `24px`), pill-shaped buttons with smooth hover transitions, subtle floating glassmorphism/white badges on the hero section, and clean circular arrow buttons (`→`).

### 2. Customer Storefront (Front-Office):

- **Header:** Brand logo on the left, clean navigation links (`Accueil`, `Catalogue`, `Collections`, `À propos`, `Contact`), and right-side utility icons (Search, User/Admin Login, Wishlist, Shopping Cart with item counter).
- **Hero Section:** Editorial layout matching the reference image—bold stacked headline on the left (e.g., "DESIGN. ÉLÉGANCE. VOTRE INTÉRIEUR."), subtext, primary pill CTA button ("Explorer le Catalogue →"), secondary button ("Nos Réalisations"), customer trust indicator, and a high-end modern living room/furniture hero visual with floating trust badges (e.g., "Livraison & Installation", "Sur Mesure & Garanti") and a "Nouvelle Collection" quick-preview card.
- **Interactive Category Filter Strip (Crucial Requirement):** Directly below the hero section, create a sleek horizontal grid of 5 interactive category cards with minimalist furniture/interior visuals and circular arrow buttons (`→`):
  1. **Cuisine** (Modern kitchens & cabinetry)
  2. **Porte d'entrée** (Luxury wooden & armored entrance doors)
  3. **Chambre** (Beds, nightstands & bedroom sets)
  4. **Dressing** (Walk-in closets & custom wardrobes)
  5. **Table TV** (Modern TV units & living room consoles)
- **Catalog & Filtering Behavior:**
  - Clicking any of the 5 category cards on the homepage must smoothly navigate to (or scroll and activate) the **Catalog Page** with that exact category filter pre-selected.
  - On the Catalog Page, provide interactive filter pills (`Tous`, `Cuisine`, `Porte d'entrée`, `Chambre`, `Dressing`, `Table TV`), price range slider, material/finish filter (Bois massif, MDF laqué, Chêne, etc.), and sorting options.
  - Product cards should show high-res images, category badge, title, dimensions, price (in TND / DT), "Voir détails" modal/page (with dimensions, materials, customization options, and "Commander / Demander un devis"), and "Ajouter au panier".
- **Featured Collection Banner:** Dark espresso/warm brown full-width rounded banner at the bottom (matching the "COZY AUTUMN" section in the reference) highlighting a flagship collection (e.g., "COLLECTION SUR-MESURE") with a white pill CTA button.

### 3. Professional Admin Dashboard (`/admin`):

Include a clean, accessible switch or login route to a full-featured **Admin Dashboard** sharing the same refined aesthetic (or clean light/warm mode):

- **Overview & KPIs:** Total Revenue (DT), Total Orders, Pending Custom Quotes, Best-Selling Category, and interactive charts (Sales by Category: Cuisine, Porte d'entrée, Chambre, Dressing, Table TV; Monthly Revenue trend).
- **Product Management (CRUD):** Table view with search and category filters allowing the admin to Add, Edit, or Delete furniture items (Title, Category dropdown with the 5 categories, Price, Dimensions, Materials, Stock status, and Image URL/upload).
- **Orders & Quote Requests Management:** Track customer orders and custom dimension requests, update statuses (`En attente`, `En fabrication`, `Livré`, `Annulé`), and view customer details.
- **Categories & Featured Banners Manager:** Toggle featured items on the homepage.

### 4. Technical & Data Setup:

- Populate the store initially with 12–15 realistic, high-end French-language furniture products distributed across all 5 categories (`Cuisine`, `Porte d'entrée`, `Chambre`, `Dressing`, `Table TV`) using curated high-resolution Unsplash furniture/interior photography.
- Ensure full responsiveness across desktop, tablet, and mobile devices, with smooth page transitions and state management so cart items, newly added admin products, and category filters work seamlessly in real time.

(backend supabase serverless and host vercel)

Backend: my own Supabase project (I'll connect it via Settings → External Supabase). Hosting: I need Vercel from day one; I'll deploy the GitHub repo to Vercel myself.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://maison-made-wood-and-wonder.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bed12ced-d54c-4757-9fe1-3a8243b36118).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
