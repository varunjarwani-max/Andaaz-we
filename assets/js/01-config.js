/* Andaaz Se — frontend script 01 of 14: AWS wiring layer (CONFIG)
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       1. AWS WIRING LAYER (Edit CONFIG to connect to your live AWS backend)
       ========================================================================= */

    const CONFIG = {
      USE_MOCK: true,
      AUTH_MODE: "mock", // "mock" | "cognito"
      API_BASE: "https://REPLACE_ME.execute-api.REPLACE_REGION.amazonaws.com/prod",
      COGNITO_USER_POOL_ID: "REPLACE_REGION_REPLACE_POOL",
      COGNITO_CLIENT_ID: "REPLACE_CLIENT_ID",
      getAuthToken: async () => {
        if (CONFIG.AUTH_MODE !== "cognito") return null;
        try {
          return window.localStorage.getItem("andaaz_cognito_id_token") || null;
        } catch (e) {
          return null;
        }
      }
    };
