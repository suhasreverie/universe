import js from "@eslint/js";
import prettierRecommended from "eslint-plugin-prettier/recommended";
import globals from "globals";

export default [
    js.configs.recommended,
    prettierRecommended,
    {
        languageOptions: {
            globals: {
                ...globals.browser,
                THREE: "readonly"
            }
        },
        rules: {
            "no-unused-vars": "warn",
            "no-console": "warn"
        }
    }
];
