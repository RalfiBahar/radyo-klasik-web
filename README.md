# Classical Music Radio

![Classical Music Radio Banner](./public/radyo-klasik-banner.png)

## [Check Out Backend](https://github.com/RalfiBahar/RadyoKlasik/tree/main/RadyoKlasikServer)

## [Check Out Mobile](https://github.com/RalfiBahar/RadyoKlasik/tree/main/RadyoKlasikMobile)

## About Us

Welcome to our online radio station for classical music lovers! We are a father and son duo passionate about sharing the beauty of classical music with enthusiasts from around the world. Tune in 24/7 for a wide range of classical music pieces, including live performances, iconic symphonies, and hidden gems.

### Live Sessions

Join us for live interactive sessions every Sunday from 10:00 AM to 12:00 PM, where we engage with listeners, share our favorite pieces, and discuss various aspects of classical music.

Feel free to connect with us via email or during our live shows. We look forward to sharing our love for classical music with you!

### Contact Us

E-Mail: [radyoklasik01@gmail.com](mailto:radyoklasik01@gmail.com)

## Running the listener

Use Node 24 and `npm ci`. For the private rehearsal, keep this repository next to `RadyoKlasik` and follow the [rehearsal guide](https://github.com/RalfiBahar/RadyoKlasik/blob/feature/self-hosted-radio/infra/REHEARSAL.md). That build uses its own configuration.

For a standalone deployment configure the API URL and live stream URL from `.env.example` at build time. The legacy client also needs its existing listener-only bootstrap value. Browser-visible settings must never contain administrative, signing or storage keys. Keep local values in an ignored environment file.

## Preview and verify the interface

The rehearsal bar switches between Mint, Paper and Nocturne. For a direct link use `/recordings?look=mint`, `?look=paper` or `?look=nocturne` on the rehearsal host. The choice stays in the current tab. Mint is the default for standard builds.

Run `npm run lint`, `npx tsc --noEmit`, `npm run build` and `npm test`. The browser tests start the built site on loopback port 3187, use a fresh Chrome profile and supply fixture data. They need Chrome installed. Use the rehearsal for real audio and chat checks.
