declare global {
  interface ImportMeta {
    env: {
      NODE_ENV: 'production' | 'development';
      PROD: boolean;
      DEV: boolean;
    };
  }
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'production' | 'development';
      PROD: boolean;
      DEV: boolean;
    }
  }
}

declare module '@solidjs/web' {
  namespace JSX {
    interface IntrinsicAttributes {
      key?: any;
    }
    interface HTMLAttributes<T> {
      key?: any;
    }
  }
}

export {};
