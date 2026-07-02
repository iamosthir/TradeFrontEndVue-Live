<template>
  <div class="min-h-screen bg-surface-900 text-white overflow-hidden">
    <!-- Animated Background -->
    <div class="fixed inset-0 overflow-hidden pointer-events-none">
      <div class="absolute top-0 left-0 w-96 h-96 bg-primary-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div class="absolute top-0 right-0 w-96 h-96 bg-primary-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      <div class="absolute bottom-0 left-1/2 w-96 h-96 bg-primary-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
    </div>

    <!-- Hero Section -->
    <section class="relative container mx-auto px-4 py-20 md:py-32">
      <div class="grid md:grid-cols-2 gap-12 items-center">
        <!-- Left Content -->
        <div class="text-center md:text-left z-10">
          <div class="inline-block mb-4 px-4 py-2 bg-gradient-to-r from-primary-600/20 to-primary-600/20 rounded-full border border-primary-500/30">
            <span class="text-primary-400 text-sm font-semibold">🚀 Professional Trading Platform</span>
          </div>
          <h1 class="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            Trade Smarter
            <span class="block bg-gradient-to-r from-primary-400 via-primary-500 to-primary-500 text-transparent bg-clip-text">
              Grow Faster
            </span>
          </h1>
          <p class="text-xl text-surface-400 mb-8 max-w-xl">
            Your all-in-one trading platform with advanced analytics, real-time market data, and powerful tools to maximize your trading success.
          </p>
          <div class="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
            <router-link
              to="/login"
              class="inline-flex items-center justify-center px-8 py-4 bg-gradient-to-r from-primary-600 to-primary-600 rounded-lg text-lg font-semibold hover:from-primary-700 hover:to-primary-700 transition-all transform hover:scale-105 shadow-lg"
            >
              Get Started Free
              <i class="pi pi-arrow-right ml-2"></i>
            </router-link>
            <router-link
              to="/packages"
              class="inline-flex items-center justify-center px-8 py-4 bg-surface-800 border-2 border-surface-700 rounded-lg text-lg font-semibold hover:bg-surface-700 hover:border-surface-600 transition-all"
            >
              View Pricing
            </router-link>
          </div>

          <!-- Stats -->
          <div class="grid grid-cols-3 gap-6 mt-12 pt-12 border-t border-surface-800">
            <div>
              <div class="text-3xl font-bold text-primary-400">50K+</div>
              <div class="text-sm text-surface-400">Active Traders</div>
            </div>
            <div>
              <div class="text-3xl font-bold text-primary-400">$2B+</div>
              <div class="text-sm text-surface-400">Trading Volume</div>
            </div>
            <div>
              <div class="text-3xl font-bold text-primary-400">99.9%</div>
              <div class="text-sm text-surface-400">Uptime</div>
            </div>
          </div>
        </div>

        <!-- Right SVG Illustration -->
        <div class="relative z-10 hidden md:block">
          <div class="relative">
            <!-- Trading Chart SVG -->
            <svg viewBox="0 0 500 400" class="w-full h-auto">
              <!-- Background Card -->
              <rect x="20" y="20" width="460" height="360" rx="20" fill="url(#cardGradient)" opacity="0.9"/>

              <!-- Grid Lines -->
              <line x1="50" y1="80" x2="450" y2="80" stroke="#374151" stroke-width="1" opacity="0.3"/>
              <line x1="50" y1="140" x2="450" y2="140" stroke="#374151" stroke-width="1" opacity="0.3"/>
              <line x1="50" y1="200" x2="450" y2="200" stroke="#374151" stroke-width="1" opacity="0.3"/>
              <line x1="50" y1="260" x2="450" y2="260" stroke="#374151" stroke-width="1" opacity="0.3"/>
              <line x1="50" y1="320" x2="450" y2="320" stroke="#374151" stroke-width="1" opacity="0.3"/>

              <!-- Animated Chart Line -->
              <path
                d="M 50 280 L 120 220 L 180 240 L 250 140 L 320 180 L 380 100 L 450 120"
                fill="none"
                stroke="url(#lineGradient)"
                stroke-width="4"
                stroke-linecap="round"
                class="animate-draw"
              />

              <!-- Area under chart -->
              <path
                d="M 50 280 L 120 220 L 180 240 L 250 140 L 320 180 L 380 100 L 450 120 L 450 340 L 50 340 Z"
                fill="url(#areaGradient)"
                opacity="0.3"
              />

              <!-- Data Points -->
              <circle cx="50" cy="280" r="5" fill="#3B82F6" class="animate-pulse"/>
              <circle cx="120" cy="220" r="5" fill="#3B82F6" class="animate-pulse" style="animation-delay: 0.2s"/>
              <circle cx="180" cy="240" r="5" fill="#3B82F6" class="animate-pulse" style="animation-delay: 0.4s"/>
              <circle cx="250" cy="140" r="5" fill="#8B5CF6" class="animate-pulse" style="animation-delay: 0.6s"/>
              <circle cx="320" cy="180" r="5" fill="#8B5CF6" class="animate-pulse" style="animation-delay: 0.8s"/>
              <circle cx="380" cy="100" r="5" fill="#EC4899" class="animate-pulse" style="animation-delay: 1s"/>
              <circle cx="450" cy="120" r="5" fill="#EC4899" class="animate-pulse" style="animation-delay: 1.2s"/>

              <!-- Floating Info Cards -->
              <g class="animate-float">
                <rect x="280" y="50" width="90" height="40" rx="8" fill="#1F2937" opacity="0.95"/>
                <text x="325" y="70" text-anchor="middle" fill="#10B981" font-size="14" font-weight="bold">+24.5%</text>
                <text x="325" y="85" text-anchor="middle" fill="#9CA3AF" font-size="10">Today</text>
              </g>

              <g class="animate-float" style="animation-delay: 0.5s">
                <rect x="100" y="160" width="90" height="40" rx="8" fill="#1F2937" opacity="0.95"/>
                <text x="145" y="180" text-anchor="middle" fill="#3B82F6" font-size="14" font-weight="bold">$1,245</text>
                <text x="145" y="195" text-anchor="middle" fill="#9CA3AF" font-size="10">Volume</text>
              </g>

              <!-- Gradients -->
              <defs>
                <linearGradient id="cardGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style="stop-color:#1F2937;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#111827;stop-opacity:1" />
                </linearGradient>
                <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" style="stop-color:#3B82F6;stop-opacity:1" />
                  <stop offset="50%" style="stop-color:#8B5CF6;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#EC4899;stop-opacity:1" />
                </linearGradient>
                <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#3B82F6;stop-opacity:0.4" />
                  <stop offset="100%" style="stop-color:#8B5CF6;stop-opacity:0" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>
      </div>
    </section>

    <!-- Features Section -->
    <section class="relative container mx-auto px-4 py-20">
      <div class="text-center mb-16">
        <h2 class="text-4xl md:text-5xl font-bold mb-4">
          Powerful Features for
          <span class="bg-gradient-to-r from-primary-400 to-primary-500 text-transparent bg-clip-text">Modern Traders</span>
        </h2>
        <p class="text-xl text-surface-400 max-w-2xl mx-auto">
          Everything you need to trade with confidence and precision
        </p>
      </div>

      <div class="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        <!-- Feature Card 1 -->
        <div class="group relative p-8 bg-gradient-to-br from-surface-800/50 to-surface-900/50 backdrop-blur-lg border border-surface-700 rounded-2xl hover:border-primary-500 transition-all duration-300 hover:scale-105">
          <div class="absolute inset-0 bg-gradient-to-br from-primary-600/0 to-primary-600/0 group-hover:from-primary-600/10 group-hover:to-primary-600/10 rounded-2xl transition-all duration-300"></div>
          <div class="relative z-10">
            <div class="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center mb-6 transform group-hover:rotate-6 transition-transform">
              <i class="pi pi-chart-line text-3xl"></i>
            </div>
            <h3 class="text-2xl font-bold mb-3">Real-Time Analytics</h3>
            <p class="text-surface-400 mb-4">
              Advanced charting tools with real-time market data and customizable indicators for informed decision making.
            </p>
            <ul class="space-y-2 text-sm text-surface-400">
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Live market data
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Technical indicators
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Custom alerts
              </li>
            </ul>
          </div>
        </div>

        <!-- Feature Card 2 -->
        <div class="group relative p-8 bg-gradient-to-br from-surface-800/50 to-surface-900/50 backdrop-blur-lg border border-surface-700 rounded-2xl hover:border-primary-500 transition-all duration-300 hover:scale-105">
          <div class="absolute inset-0 bg-gradient-to-br from-primary-600/0 to-primary-600/0 group-hover:from-primary-600/10 group-hover:to-primary-600/10 rounded-2xl transition-all duration-300"></div>
          <div class="relative z-10">
            <div class="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center mb-6 transform group-hover:rotate-6 transition-transform">
              <i class="pi pi-shield text-3xl"></i>
            </div>
            <h3 class="text-2xl font-bold mb-3">Bank-Level Security</h3>
            <p class="text-surface-400 mb-4">
              Your data and funds are protected with enterprise-grade encryption and multi-factor authentication.
            </p>
            <ul class="space-y-2 text-sm text-surface-400">
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                256-bit encryption
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                2FA authentication
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Cold storage
              </li>
            </ul>
          </div>
        </div>

        <!-- Feature Card 3 -->
        <div class="group relative p-8 bg-gradient-to-br from-surface-800/50 to-surface-900/50 backdrop-blur-lg border border-surface-700 rounded-2xl hover:border-primary-500 transition-all duration-300 hover:scale-105">
          <div class="absolute inset-0 bg-gradient-to-br from-primary-600/0 to-primary-600/0 group-hover:from-primary-600/10 group-hover:to-primary-600/10 rounded-2xl transition-all duration-300"></div>
          <div class="relative z-10">
            <div class="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center mb-6 transform group-hover:rotate-6 transition-transform">
              <i class="pi pi-bolt text-3xl"></i>
            </div>
            <h3 class="text-2xl font-bold mb-3">Lightning Fast</h3>
            <p class="text-surface-400 mb-4">
              Execute trades in milliseconds with our optimized infrastructure and low-latency connections.
            </p>
            <ul class="space-y-2 text-sm text-surface-400">
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                &lt;10ms execution
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                99.9% uptime
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Global servers
              </li>
            </ul>
          </div>
        </div>

        <!-- Feature Card 4 -->
        <div class="group relative p-8 bg-gradient-to-br from-surface-800/50 to-surface-900/50 backdrop-blur-lg border border-surface-700 rounded-2xl hover:border-yellow-500 transition-all duration-300 hover:scale-105">
          <div class="absolute inset-0 bg-gradient-to-br from-yellow-600/0 to-orange-600/0 group-hover:from-yellow-600/10 group-hover:to-orange-600/10 rounded-2xl transition-all duration-300"></div>
          <div class="relative z-10">
            <div class="w-16 h-16 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-2xl flex items-center justify-center mb-6 transform group-hover:rotate-6 transition-transform">
              <i class="pi pi-code text-3xl"></i>
            </div>
            <h3 class="text-2xl font-bold mb-3">Advanced API</h3>
            <p class="text-surface-400 mb-4">
              Build custom trading bots and integrate with your existing systems using our powerful REST & WebSocket APIs.
            </p>
            <ul class="space-y-2 text-sm text-surface-400">
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                RESTful API
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                WebSocket feeds
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Full documentation
              </li>
            </ul>
          </div>
        </div>

        <!-- Feature Card 5 -->
        <div class="group relative p-8 bg-gradient-to-br from-surface-800/50 to-surface-900/50 backdrop-blur-lg border border-surface-700 rounded-2xl hover:border-primary-500 transition-all duration-300 hover:scale-105">
          <div class="absolute inset-0 bg-gradient-to-br from-primary-600/0 to-rose-600/0 group-hover:from-primary-600/10 group-hover:to-rose-600/10 rounded-2xl transition-all duration-300"></div>
          <div class="relative z-10">
            <div class="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center mb-6 transform group-hover:rotate-6 transition-transform">
              <i class="pi pi-mobile text-3xl"></i>
            </div>
            <h3 class="text-2xl font-bold mb-3">Mobile Trading</h3>
            <p class="text-surface-400 mb-4">
              Trade on the go with our native mobile apps for iOS and Android with full desktop features.
            </p>
            <ul class="space-y-2 text-sm text-surface-400">
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                iOS & Android apps
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Push notifications
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Biometric login
              </li>
            </ul>
          </div>
        </div>

        <!-- Feature Card 6 -->
        <div class="group relative p-8 bg-gradient-to-br from-surface-800/50 to-surface-900/50 backdrop-blur-lg border border-surface-700 rounded-2xl hover:border-primary-500 transition-all duration-300 hover:scale-105">
          <div class="absolute inset-0 bg-gradient-to-br from-primary-600/0 to-primary-600/0 group-hover:from-primary-600/10 group-hover:to-primary-600/10 rounded-2xl transition-all duration-300"></div>
          <div class="relative z-10">
            <div class="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center mb-6 transform group-hover:rotate-6 transition-transform">
              <i class="pi pi-users text-3xl"></i>
            </div>
            <h3 class="text-2xl font-bold mb-3">Community & Support</h3>
            <p class="text-surface-400 mb-4">
              Join a thriving community of traders and get 24/7 support from our expert team.
            </p>
            <ul class="space-y-2 text-sm text-surface-400">
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                24/7 live support
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Trading community
              </li>
              <li class="flex items-center">
                <i class="pi pi-check-circle text-green-400 mr-2"></i>
                Educational resources
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- Testimonials Section -->
    <section class="relative container mx-auto px-4 py-20">
      <div class="text-center mb-16">
        <h2 class="text-4xl md:text-5xl font-bold mb-4">
          Trusted by
          <span class="bg-gradient-to-r from-primary-400 to-primary-500 text-transparent bg-clip-text">Thousands</span>
        </h2>
        <p class="text-xl text-surface-400">See what our traders are saying</p>
      </div>

      <div class="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        <div class="p-6 bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-xl">
          <div class="flex items-center mb-4">
            <div class="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-500 rounded-full flex items-center justify-center text-xl font-bold">JD</div>
            <div class="ml-4">
              <div class="font-semibold">John Doe</div>
              <div class="text-sm text-surface-400">Day Trader</div>
            </div>
          </div>
          <div class="flex mb-3">
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
          </div>
          <p class="text-surface-300">
            "TraderVue has transformed my trading game. The real-time analytics and lightning-fast execution are unmatched!"
          </p>
        </div>

        <div class="p-6 bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-xl">
          <div class="flex items-center mb-4">
            <div class="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-500 rounded-full flex items-center justify-center text-xl font-bold">SM</div>
            <div class="ml-4">
              <div class="font-semibold">Sarah Miller</div>
              <div class="text-sm text-surface-400">Crypto Trader</div>
            </div>
          </div>
          <div class="flex mb-3">
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
          </div>
          <p class="text-surface-300">
            "Best trading platform I've used. The API is powerful and the mobile app keeps me connected 24/7."
          </p>
        </div>

        <div class="p-6 bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-xl">
          <div class="flex items-center mb-4">
            <div class="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-xl font-bold">MJ</div>
            <div class="ml-4">
              <div class="font-semibold">Michael Johnson</div>
              <div class="text-sm text-surface-400">Swing Trader</div>
            </div>
          </div>
          <div class="flex mb-3">
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
            <i class="pi pi-star-fill text-yellow-400"></i>
          </div>
          <p class="text-surface-300">
            "The customer support is incredible. They're always there when I need help, and the community is amazing!"
          </p>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="relative container mx-auto px-4 py-20">
      <div class="max-w-4xl mx-auto bg-gradient-to-r from-primary-600/20 via-primary-600/20 to-primary-600/20 backdrop-blur-lg border border-surface-700 rounded-3xl p-12 text-center">
        <h2 class="text-4xl md:text-5xl font-bold mb-6">
          Ready to Start Trading?
        </h2>
        <p class="text-xl text-surface-300 mb-8 max-w-2xl mx-auto">
          Join thousands of traders worldwide. Get started with our free account and experience the future of trading.
        </p>
        <div class="flex flex-col sm:flex-row gap-4 justify-center">
          <router-link
            to="/login"
            class="inline-flex items-center justify-center px-8 py-4 bg-gradient-to-r from-primary-600 to-primary-600 rounded-lg text-lg font-semibold hover:from-primary-700 hover:to-primary-700 transition-all transform hover:scale-105 shadow-lg"
          >
            Create Free Account
            <i class="pi pi-arrow-right ml-2"></i>
          </router-link>
          <router-link
            to="/support"
            class="inline-flex items-center justify-center px-8 py-4 bg-surface-800 border-2 border-surface-700 rounded-lg text-lg font-semibold hover:bg-surface-700 hover:border-surface-600 transition-all"
          >
            Contact Sales
            <i class="pi pi-phone ml-2"></i>
          </router-link>
        </div>

        <!-- Trust Badges -->
        <div class="mt-12 pt-8 border-t border-surface-700">
          <p class="text-sm text-surface-400 mb-4">Trusted and secure</p>
          <div class="flex justify-center items-center gap-8 flex-wrap">
            <div class="flex items-center text-surface-400">
              <i class="pi pi-shield text-2xl mr-2 text-green-400"></i>
              <span>SSL Encrypted</span>
            </div>
            <div class="flex items-center text-surface-400">
              <i class="pi pi-verified text-2xl mr-2 text-primary-400"></i>
              <span>Verified Platform</span>
            </div>
            <div class="flex items-center text-surface-400">
              <i class="pi pi-globe text-2xl mr-2 text-primary-400"></i>
              <span>Global Coverage</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
// Home page component
</script>

<style scoped>
@keyframes blob {
  0%, 100% {
    transform: translate(0, 0) scale(1);
  }
  33% {
    transform: translate(30px, -50px) scale(1.1);
  }
  66% {
    transform: translate(-20px, 20px) scale(0.9);
  }
}

.animate-blob {
  animation: blob 7s infinite;
}

.animation-delay-2000 {
  animation-delay: 2s;
}

.animation-delay-4000 {
  animation-delay: 4s;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
}

.animate-float {
  animation: float 3s ease-in-out infinite;
}

@keyframes draw {
  0% {
    stroke-dasharray: 1000;
    stroke-dashoffset: 1000;
  }
  100% {
    stroke-dasharray: 1000;
    stroke-dashoffset: 0;
  }
}

.animate-draw {
  animation: draw 2s ease-in-out forwards;
}
</style>
