import { create } from "zustand";

type ShellState = {
  collapsed: boolean;
  channelsOpen: boolean;
  toggleSidebar: () => void;
  toggleChannels: () => void;
};

export const useShellState = create<ShellState>((set) => ({
  collapsed: false,
  channelsOpen: true,
  toggleSidebar: () => set(({ collapsed }) => ({ collapsed: !collapsed })),
  toggleChannels: () => set(({ channelsOpen }) => ({ channelsOpen: !channelsOpen })),
}));
