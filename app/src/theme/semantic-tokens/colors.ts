import type { SemanticTokens } from "@pandacss/types";

export const semanticColors = {
  bg: {
    canvas: {
      value: { base: "{colors.stone.2}", _dark: "{colors.stoneDark.1}" },
    },
    DEFAULT: {
      value: { base: "{colors.stone.2}", _dark: "{colors.stoneDark.1}" },
    },
    panel: {
      DEFAULT: {
        value: { base: "{colors.stone.1}", _dark: "{colors.stoneDark.2}" },
      },
      hover: {
        value: { base: "{colors.stone.2}", _dark: "{colors.stoneDark.3}" },
      },
    },
    subtle: {
      value: { base: "{colors.stone.3}", _dark: "{colors.stoneDark.3}" },
    },
    muted: {
      value: { base: "{colors.stone.4}", _dark: "{colors.stoneDark.4}" },
    },
    emphasized: {
      value: { base: "{colors.stone.5}", _dark: "{colors.stoneDark.5}" },
    },
    sidebar: {
      value: { base: "{colors.stone.3}", _dark: "{colors.stoneDark.2}" },
    },
    disabled: {
      value: { base: "{colors.stone.4}", _dark: "{colors.stoneDark.4}" },
    },
  },
  overlay: {
    DEFAULT: {
      value: { base: "{colors.overlay.light}", _dark: "{colors.overlay.dark}" },
    },
  },
  fg: {
    DEFAULT: {
      value: { base: "{colors.stone.12}", _dark: "{colors.stoneDark.12}" },
    },
    secondary: {
      value: { base: "{colors.stone.11}", _dark: "{colors.stoneDark.11}" },
    },
    muted: {
      value: { base: "{colors.stone.10}", _dark: "{colors.stoneDark.10}" },
    },
    subtle: {
      value: { base: "{colors.stone.9}", _dark: "{colors.stoneDark.9}" },
    },
    disabled: {
      value: { base: "{colors.stone.8}", _dark: "{colors.stoneDark.8}" },
    },
    contrast: {
      value: { base: "{colors.stone.1}", _dark: "{colors.stoneDark.1}" },
    },
  },
  brand: {
    solid: {
      DEFAULT: {
        value: { base: "{colors.caramel.9}", _dark: "{colors.caramelDark.9}" },
      },
      hover: {
        value: { base: "{colors.caramel.10}", _dark: "{colors.caramelDark.10}" },
      },
      active: {
        value: { base: "{colors.caramel.11}", _dark: "{colors.caramelDark.8}" },
      },
    },
    fg: {
      value: { base: "{colors.caramel.11}", _dark: "{colors.caramelDark.11}" },
    },
    surface: {
      DEFAULT: {
        value: { base: "{colors.caramel.3}", _dark: "{colors.caramelDark.3}" },
      },
      muted: {
        value: { base: "{colors.caramel.2}", _dark: "{colors.caramelDark.2}" },
      },
    },
    border: {
      value: { base: "{colors.caramel.6}", _dark: "{colors.caramelDark.6}" },
    },
  },
  border: {
    subtle: {
      value: { base: "{colors.stone.4}", _dark: "{colors.stoneDark.4}" },
    },
    DEFAULT: {
      value: { base: "{colors.stone.5}", _dark: "{colors.stoneDark.5}" },
    },
    interactive: {
      value: { base: "{colors.stone.6}", _dark: "{colors.stoneDark.6}" },
    },
    emphasized: {
      value: { base: "{colors.stone.7}", _dark: "{colors.stoneDark.7}" },
    },
  },
  focus: {
    ring: {
      value: { base: "{colors.caramel.9}", _dark: "{colors.caramelDark.9}" },
    },
  },
  status: {
    connected: {
      bg: {
        value: { base: "{colors.emerald.2}", _dark: "{colors.emeraldDark.2}" },
      },
      fg: {
        value: { base: "{colors.emerald.11}", _dark: "{colors.emeraldDark.11}" },
      },
      dot: {
        value: { base: "{colors.emerald.9}", _dark: "{colors.emeraldDark.9}" },
      },
      border: {
        value: { base: "{colors.emerald.6}", _dark: "{colors.emeraldDark.6}" },
      },
    },
    warning: {
      bg: {
        value: { base: "{colors.amber.2}", _dark: "{colors.amberDark.2}" },
      },
      fg: {
        value: { base: "{colors.amber.11}", _dark: "{colors.amberDark.11}" },
      },
      dot: {
        value: { base: "{colors.amber.9}", _dark: "{colors.amberDark.9}" },
      },
      border: {
        value: { base: "{colors.amber.6}", _dark: "{colors.amberDark.6}" },
      },
    },
    info: {
      bg: {
        value: { base: "{colors.wave.2}", _dark: "{colors.waveDark.2}" },
      },
      fg: {
        value: { base: "{colors.wave.11}", _dark: "{colors.waveDark.11}" },
      },
      dot: {
        value: { base: "{colors.wave.9}", _dark: "{colors.waveDark.9}" },
      },
      border: {
        value: { base: "{colors.wave.6}", _dark: "{colors.waveDark.6}" },
      },
    },
    danger: {
      bg: {
        value: { base: "{colors.red.2}", _dark: "{colors.redDark.2}" },
      },
      fg: {
        value: { base: "{colors.red.11}", _dark: "{colors.redDark.11}" },
      },
      dot: {
        value: { base: "{colors.red.9}", _dark: "{colors.redDark.9}" },
      },
      border: {
        value: { base: "{colors.red.6}", _dark: "{colors.redDark.6}" },
      },
    },
  },
  chart: {
    hr: {
      value: { base: "{colors.pulse.9}", _dark: "{colors.pulseDark.9}" },
    },
    rr: {
      value: { base: "{colors.wave.9}", _dark: "{colors.waveDark.9}" },
    },
    vlf: {
      value: { base: "{colors.stone.8}", _dark: "{colors.stoneDark.8}" },
    },
    lf: {
      value: { base: "{colors.amber.9}", _dark: "{colors.amberDark.9}" },
    },
    hf: {
      value: { base: "{colors.wave.9}", _dark: "{colors.waveDark.9}" },
    },
  },
} satisfies NonNullable<SemanticTokens["colors"]>;
