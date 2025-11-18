module.exports = {
  packagerConfig: {
    name: "Quick Screening",
    executableName: "quick-screening",
    asar: true
  },
  rebuildConfig: {},
  makers: [
    {
      name: "@electron-forge/maker-squirrel",
      config: {
        name: "QuickScreening"
      }
    },
    {
      name: "@electron-forge/maker-zip",
      platforms: ["darwin", "linux"]
    },
    {
      name: "@electron-forge/maker-deb",
      config: {}
    },
    {
      name: "@electron-forge/maker-rpm",
      config: {}
    }
  ]
};
