export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  thumbnailUrl?: string;
  htmlContent: string;
  isFeatured?: boolean;
  isPremium?: boolean;
  usesCount?: number;
  createdAt?: string;
}

export const starterTemplates: Template[] = [
  {
    id: "portfolio-minimal",
    name: "Minimal Portfolio",
    description: "Clean, modern portfolio for designers and developers",
    category: "portfolio",
    isFeatured: true,
    usesCount: 2847,
    createdAt: "2025-12-01",
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Portfolio</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; background: #0a0a0a; color: #fff; min-height: 100vh; }
    .container { max-width: 1200px; margin: 0 auto; padding: 60px 20px; }
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 100px; }
    .logo { font-size: 24px; font-weight: 700; }
    nav { display: flex; gap: 30px; }
    nav a { color: #888; text-decoration: none; transition: color 0.2s; }
    nav a:hover { color: #fff; }
    .hero { margin-bottom: 100px; }
    .hero h1 { font-size: 72px; font-weight: 700; line-height: 1.1; margin-bottom: 20px; }
    .hero p { font-size: 20px; color: #888; max-width: 500px; }
    .projects { display: grid; grid-template-columns: repeat(2, 1fr); gap: 40px; }
    .project { background: #111; border-radius: 12px; overflow: hidden; transition: transform 0.3s; }
    .project:hover { transform: translateY(-5px); }
    .project-image { aspect-ratio: 16/10; background: linear-gradient(135deg, #333, #222); }
    .project-info { padding: 24px; }
    .project-info h3 { font-size: 20px; margin-bottom: 8px; }
    .project-info p { color: #888; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="logo">John.dev</div>
      <nav>
        <a href="#">Work</a>
        <a href="#">About</a>
        <a href="#">Contact</a>
      </nav>
    </header>
    <section class="hero">
      <h1>Creative<br/>Developer</h1>
      <p>I craft beautiful digital experiences with clean code and thoughtful design.</p>
    </section>
    <section class="projects">
      <div class="project">
        <div class="project-image"></div>
        <div class="project-info">
          <h3>Project Alpha</h3>
          <p>Web Design • Development</p>
        </div>
      </div>
      <div class="project">
        <div class="project-image"></div>
        <div class="project-info">
          <h3>Project Beta</h3>
          <p>Branding • UI/UX</p>
        </div>
      </div>
    </section>
  </div>
</body>
</html>`,
  },
  {
    id: "landing-saas",
    name: "SaaS Landing Page",
    description: "Modern landing page for SaaS products with hero and features",
    category: "business",
    isFeatured: true,
    usesCount: 4521,
    createdAt: "2025-11-15",
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SaaS Product</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; background: #fff; color: #111; }
    .container { max-width: 1200px; margin: 0 auto; padding: 0 20px; }
    header { padding: 20px 0; display: flex; justify-content: space-between; align-items: center; }
    .logo { font-size: 24px; font-weight: 700; color: #6366f1; }
    nav { display: flex; gap: 30px; align-items: center; }
    nav a { color: #666; text-decoration: none; }
    .btn { background: #6366f1; color: #fff; padding: 10px 24px; border-radius: 8px; text-decoration: none; }
    .hero { text-align: center; padding: 100px 20px; background: linear-gradient(180deg, #f8fafc 0%, #fff 100%); }
    .hero h1 { font-size: 56px; font-weight: 700; margin-bottom: 20px; line-height: 1.2; }
    .hero p { font-size: 20px; color: #666; max-width: 600px; margin: 0 auto 40px; }
    .hero .btn { font-size: 18px; padding: 16px 32px; }
    .features { padding: 80px 20px; }
    .features h2 { text-align: center; font-size: 36px; margin-bottom: 60px; }
    .features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 40px; }
    .feature { text-align: center; padding: 30px; }
    .feature-icon { width: 60px; height: 60px; background: #6366f1; border-radius: 16px; margin: 0 auto 20px; }
    .feature h3 { font-size: 20px; margin-bottom: 12px; }
    .feature p { color: #666; }
  </style>
</head>
<body>
  <header class="container">
    <div class="logo">Acme</div>
    <nav>
      <a href="#">Features</a>
      <a href="#">Pricing</a>
      <a href="#">About</a>
      <a href="#" class="btn">Get Started</a>
    </nav>
  </header>
  <section class="hero">
    <div class="container">
      <h1>Build better products<br/>faster than ever</h1>
      <p>The all-in-one platform for teams to collaborate, build, and ship amazing products.</p>
      <a href="#" class="btn">Start Free Trial →</a>
    </div>
  </section>
  <section class="features">
    <div class="container">
      <h2>Everything you need</h2>
      <div class="features-grid">
        <div class="feature">
          <div class="feature-icon"></div>
          <h3>Fast Performance</h3>
          <p>Lightning-fast load times and optimized performance.</p>
        </div>
        <div class="feature">
          <div class="feature-icon"></div>
          <h3>Team Collaboration</h3>
          <p>Work together seamlessly with real-time updates.</p>
        </div>
        <div class="feature">
          <div class="feature-icon"></div>
          <h3>Analytics</h3>
          <p>Deep insights into your product and user behavior.</p>
        </div>
      </div>
    </div>
  </section>
</body>
</html>`,
  },
  {
    id: "ecommerce-product",
    name: "Product Page",
    description: "E-commerce product page with gallery and purchase options",
    category: "ecommerce",
    usesCount: 1893,
    createdAt: "2025-11-20",
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Product</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; background: #fff; color: #111; }
    .container { max-width: 1200px; margin: 0 auto; padding: 40px 20px; }
    .product { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; }
    .gallery { display: grid; grid-template-columns: 80px 1fr; gap: 20px; }
    .thumbnails { display: flex; flex-direction: column; gap: 10px; }
    .thumbnail { width: 80px; height: 80px; background: #f5f5f5; border-radius: 8px; cursor: pointer; border: 2px solid transparent; }
    .thumbnail.active { border-color: #111; }
    .main-image { aspect-ratio: 1; background: #f5f5f5; border-radius: 16px; }
    .info h1 { font-size: 32px; font-weight: 600; margin-bottom: 10px; }
    .price { font-size: 28px; font-weight: 700; margin-bottom: 20px; }
    .description { color: #666; line-height: 1.6; margin-bottom: 30px; }
    .options { margin-bottom: 30px; }
    .option-label { font-weight: 600; margin-bottom: 10px; display: block; }
    .sizes { display: flex; gap: 10px; }
    .size { width: 50px; height: 50px; border: 2px solid #ddd; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-weight: 600; }
    .size.active { border-color: #111; background: #111; color: #fff; }
    .add-to-cart { width: 100%; padding: 18px; background: #111; color: #fff; border: none; border-radius: 12px; font-size: 16px; font-weight: 600; cursor: pointer; }
    .add-to-cart:hover { background: #333; }
  </style>
</head>
<body>
  <div class="container">
    <div class="product">
      <div class="gallery">
        <div class="thumbnails">
          <div class="thumbnail active"></div>
          <div class="thumbnail"></div>
          <div class="thumbnail"></div>
          <div class="thumbnail"></div>
        </div>
        <div class="main-image"></div>
      </div>
      <div class="info">
        <h1>Premium Sneakers</h1>
        <div class="price">$189.00</div>
        <p class="description">Crafted with premium materials for ultimate comfort and style. Features a responsive cushioning system and breathable mesh upper.</p>
        <div class="options">
          <span class="option-label">Size</span>
          <div class="sizes">
            <div class="size">7</div>
            <div class="size active">8</div>
            <div class="size">9</div>
            <div class="size">10</div>
            <div class="size">11</div>
          </div>
        </div>
        <button class="add-to-cart">Add to Cart</button>
      </div>
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: "blog-article",
    name: "Blog Article",
    description: "Clean blog post layout with typography and sidebar",
    category: "blog",
    usesCount: 3210,
    createdAt: "2025-10-25",
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Blog Post</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Georgia, serif; background: #fff; color: #222; line-height: 1.8; }
    .container { max-width: 700px; margin: 0 auto; padding: 60px 20px; }
    .meta { color: #888; font-size: 14px; margin-bottom: 20px; font-family: system-ui, sans-serif; }
    h1 { font-size: 42px; font-weight: 700; line-height: 1.3; margin-bottom: 30px; }
    .featured-image { width: 100%; aspect-ratio: 16/9; background: #f0f0f0; border-radius: 12px; margin-bottom: 40px; }
    p { margin-bottom: 24px; font-size: 19px; }
    h2 { font-size: 28px; margin: 40px 0 20px; }
    blockquote { border-left: 4px solid #ddd; padding-left: 24px; margin: 30px 0; font-style: italic; color: #555; }
    .author { display: flex; align-items: center; gap: 16px; padding: 30px 0; border-top: 1px solid #eee; margin-top: 60px; }
    .author-avatar { width: 60px; height: 60px; background: #ddd; border-radius: 50%; }
    .author-info h4 { font-family: system-ui, sans-serif; font-size: 16px; }
    .author-info p { color: #888; font-size: 14px; font-family: system-ui, sans-serif; margin: 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="meta">Technology • 5 min read • Jan 10, 2026</div>
    <h1>The Future of Web Development in 2026</h1>
    <div class="featured-image"></div>
    <p>The landscape of web development continues to evolve at a breathtaking pace. As we enter 2026, several key trends are reshaping how we build and deploy web applications.</p>
    <h2>AI-Powered Development</h2>
    <p>Artificial intelligence has become an integral part of the development workflow. From code generation to automated testing, AI tools are dramatically increasing developer productivity.</p>
    <blockquote>"The best developers of 2026 are those who know how to leverage AI effectively while maintaining their creative and problem-solving skills."</blockquote>
    <p>This shift doesn't replace developers but rather amplifies their capabilities, allowing them to focus on higher-level architecture and user experience decisions.</p>
    <div class="author">
      <div class="author-avatar"></div>
      <div class="author-info">
        <h4>Sarah Chen</h4>
        <p>Senior Developer & Tech Writer</p>
      </div>
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: "dashboard-analytics",
    name: "Analytics Dashboard",
    description: "Data dashboard with charts, metrics, and navigation",
    category: "dashboard",
    isPremium: true,
    usesCount: 1567,
    createdAt: "2025-12-10",
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; display: flex; min-height: 100vh; }
    .sidebar { width: 240px; background: #1e293b; padding: 24px; }
    .logo { font-size: 20px; font-weight: 700; margin-bottom: 40px; color: #fff; }
    .nav-item { display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 8px; color: #94a3b8; margin-bottom: 4px; cursor: pointer; }
    .nav-item:hover { background: #334155; color: #fff; }
    .nav-item.active { background: #3b82f6; color: #fff; }
    .main { flex: 1; padding: 24px; }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .header h1 { font-size: 28px; color: #fff; }
    .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
    .metric { background: #1e293b; padding: 24px; border-radius: 12px; }
    .metric-label { color: #94a3b8; font-size: 14px; margin-bottom: 8px; }
    .metric-value { font-size: 32px; font-weight: 700; color: #fff; }
    .metric-change { font-size: 14px; color: #22c55e; margin-top: 8px; }
    .chart { background: #1e293b; border-radius: 12px; padding: 24px; height: 300px; display: flex; align-items: flex-end; gap: 8px; }
    .bar { flex: 1; background: linear-gradient(to top, #3b82f6, #60a5fa); border-radius: 4px 4px 0 0; }
  </style>
</head>
<body>
  <div class="sidebar">
    <div class="logo">Dashboard</div>
    <div class="nav-item active">📊 Analytics</div>
    <div class="nav-item">👥 Users</div>
    <div class="nav-item">📦 Products</div>
    <div class="nav-item">💳 Billing</div>
    <div class="nav-item">⚙️ Settings</div>
  </div>
  <div class="main">
    <div class="header">
      <h1>Analytics Overview</h1>
    </div>
    <div class="metrics">
      <div class="metric">
        <div class="metric-label">Total Revenue</div>
        <div class="metric-value">$84,254</div>
        <div class="metric-change">↑ 12.5% from last month</div>
      </div>
      <div class="metric">
        <div class="metric-label">Active Users</div>
        <div class="metric-value">12,847</div>
        <div class="metric-change">↑ 8.2% from last month</div>
      </div>
      <div class="metric">
        <div class="metric-label">Conversion Rate</div>
        <div class="metric-value">3.24%</div>
        <div class="metric-change">↑ 2.1% from last month</div>
      </div>
      <div class="metric">
        <div class="metric-label">Avg. Session</div>
        <div class="metric-value">4m 32s</div>
        <div class="metric-change">↑ 15% from last month</div>
      </div>
    </div>
    <div class="chart">
      <div class="bar" style="height: 60%"></div>
      <div class="bar" style="height: 80%"></div>
      <div class="bar" style="height: 45%"></div>
      <div class="bar" style="height: 90%"></div>
      <div class="bar" style="height: 70%"></div>
      <div class="bar" style="height: 55%"></div>
      <div class="bar" style="height: 85%"></div>
      <div class="bar" style="height: 75%"></div>
      <div class="bar" style="height: 95%"></div>
      <div class="bar" style="height: 65%"></div>
      <div class="bar" style="height: 72%"></div>
      <div class="bar" style="height: 88%"></div>
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: "agency-creative",
    name: "Creative Agency",
    description: "Bold agency landing page with case studies",
    category: "business",
    isFeatured: true,
    usesCount: 2156,
    createdAt: "2025-11-28",
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Creative Agency</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; background: #fff; color: #111; }
    .container { max-width: 1400px; margin: 0 auto; padding: 0 40px; }
    header { padding: 30px 0; display: flex; justify-content: space-between; align-items: center; }
    .logo { font-size: 28px; font-weight: 900; letter-spacing: -1px; }
    nav a { margin-left: 40px; color: #666; text-decoration: none; font-weight: 500; }
    .hero { padding: 120px 0; }
    .hero h1 { font-size: 80px; font-weight: 900; line-height: 1; letter-spacing: -3px; max-width: 800px; }
    .hero p { font-size: 22px; color: #666; margin-top: 30px; max-width: 500px; }
    .cta { display: inline-flex; align-items: center; gap: 10px; margin-top: 40px; font-size: 18px; font-weight: 600; text-decoration: none; color: #111; }
    .cases { display: grid; grid-template-columns: repeat(2, 1fr); gap: 30px; padding: 60px 0; }
    .case { position: relative; aspect-ratio: 4/3; background: linear-gradient(135deg, #667eea, #764ba2); border-radius: 20px; overflow: hidden; }
    .case-info { position: absolute; bottom: 0; left: 0; right: 0; padding: 30px; background: linear-gradient(transparent, rgba(0,0,0,0.8)); color: #fff; }
    .case-info h3 { font-size: 24px; margin-bottom: 5px; }
    .case-info p { color: rgba(255,255,255,0.7); }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="logo">STUDIO</div>
      <nav>
        <a href="#">Work</a>
        <a href="#">Services</a>
        <a href="#">About</a>
        <a href="#">Contact</a>
      </nav>
    </header>
    <section class="hero">
      <h1>We create brands that matter.</h1>
      <p>A creative agency focused on building memorable digital experiences and brand identities.</p>
      <a href="#" class="cta">View Our Work →</a>
    </section>
    <section class="cases">
      <div class="case">
        <div class="case-info">
          <h3>Nike Campaign</h3>
          <p>Branding • Digital</p>
        </div>
      </div>
      <div class="case">
        <div class="case-info">
          <h3>Spotify Redesign</h3>
          <p>UI/UX • Product</p>
        </div>
      </div>
    </section>
  </div>
</body>
</html>`,
  },
];
