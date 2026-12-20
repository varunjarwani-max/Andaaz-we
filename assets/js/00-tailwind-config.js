/* Andaaz Se — Tailwind Play CDN theme tokens.
   Must load after the Tailwind CDN script and before the page renders. */

    if (typeof tailwind !== "undefined") {
      tailwind.config = {
        theme: {
          extend: {
            colors: {
              cream: { 50: '#FFFDF9', 100: '#FDF8F0', 200: '#F7ECD9', 300: '#EEDBBE' },
              saffron: { 50: '#FFF4EC', 100: '#FFE4D0', 500: '#D95D1E', 600: '#BC4B13', 700: '#9A3B0D' },
              marigold: { 100: '#FEF3C7', 400: '#FBBF24', 500: '#F59E0B', 600: '#D97706' },
              cocoa: { 700: '#5C3A21', 800: '#472B17', 900: '#311C0E' }
            },
            fontFamily: {
              sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
              serif: ['"Playfair Display"', 'Georgia', 'serif'],
              hand: ['"Kalam"', '"Segoe Script"', 'cursive']
            }
          }
        }
      };
    }
