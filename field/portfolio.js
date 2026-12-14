const $=s=>document.querySelector(s);
const icons={
  pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8Z',mountain:'M2 19L10 4l4 8 3-5 5 12zM6 12l3-1 2 2 2-3',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2C5 7 5 17 12 22C19 17 19 7 12 2Z',
  git:'<path stroke="none" fill="currentColor" d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.56v-2.16c-3.21.71-3.89-1.36-3.89-1.36-.52-1.34-1.28-1.7-1.28-1.7-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.04 1.76 2.72 1.26 3.38.96.1-.74.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.3-.51-1.47.12-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.24 2.76.12 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.4-5.26 5.69.41.36.78 1.06.78 2.14v3.16c0 .31.21.67.79.56A11.5 11.5 0 0 0 12 .7"/>',
  terminal:'M4 5l7 7-7 7m9-1h7',menu:'M3 6h18M3 12h18M3 18h18',out:'M5 19L19 5M6 5h13v13',right:'M3 12h18m-7-7 7 7-7 7',left:'M21 12H3m7-7-7 7 7 7',down:'M12 3v18m-7-7 7 7 7-7',up:'M12 21V3m-7 7 7-7 7 7',flask:'M8 3h8m-7 0v7L3 20a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1l-6-10V3M7 14h10',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  net:'M9 2h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 7v5m-7 4v-4h14v4',
  pi:'M3 8Q3 5 6 5H21M9 5q0 11-3 15m10-15v12q0 4 5 2',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 3l-4 18'
};
function icon(name){return '<i data-icon="'+name+'"></i>'}
function renderIcons(root=document){
  root.querySelectorAll('i[data-icon]:empty').forEach(i=>{
    const d=icons[i.dataset.icon];
    i.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(d[0]==='<'?d:'<path d="'+d+'"/>')+'</svg>';
  });
}
const projects=[
 {id:'connect',name:'EX.IGNOTO Connect',status:'Public preview',tone:'mint',category:'Android · Java',
  desc:'An Android app for sharing a sample link over NFC or an offline QR code.',
  notes:[['One link, three routes','I wanted to see how much of the handoff could happen on the device. The app can present a sample URL via NFC, display a QR code or use the Android share sheet. The preview uses example.org and a sample profile. It requests no internet permission.'],
  ['What I tested','I installed the signed preview on an Android device and checked the identity card and radar display. I still need to verify the full NFC and QR handoff across devices. Editable profiles are planned.']],
  links:[['Download preview','https://github.com/Anukal-Chutani/exignoto-connect-preview/releases/tag/v0.3.1-preview'],['Source & docs','https://github.com/Anukal-Chutani/exignoto-connect-preview']]},
 {id:'cluster',name:'PocketCluster V2',status:'In development',tone:'blue',category:'Distributed computing · Python',
  desc:'An experiment in sharing a computing job across phones and laptops on Wi-Fi.',
  notes:[['The first run','I split a prime count between two phones using Python. Together they found 17,984 primes below 200,000. Getting the right answer was the easy part. The combined run took 1.659 seconds, slower than my reference run.'],
  ['Where V2 is headed','I’m designing a browser worker that the owner can start and pause. A coordinator would split a job into chunks, collect the results and reassign unfinished chunks when a device leaves. The first thing to measure is how large a chunk needs to be to justify the coordination cost.']],
  links:[['Simulate a workload','#lab/cluster'],['Read the experiment','#post/phones']]},
 {id:'nexus',name:'NEXUS',status:'Operational',tone:'mint',category:'Hardware · Linux',
  desc:'A second life for an old laptop as a home server for storage and local services.',
  notes:[['A server I already owned','I repurposed a Dell Latitude laptop as a small network storage server. Its built-in screen, keyboard and network port made it easy to get started without buying a dedicated appliance.'],
  ['Separating responsibilities','Shared files and local applications serve different purposes. Keeping them separate means I can change a service without reorganising everyone’s files. The diagram shows the design at a high level. The rack illustration is conceptual.']],
  links:[['Explore the architecture','#lab/nexus'],['Read the build notes','#post/server']]},
 {id:'studio',name:'EX.IGNOTO Studio',status:'Prototype',category:'Python · FFmpeg',
  desc:'A local pipeline for rendering short vertical videos from code.',
  notes:[['From a timeline to a video','I separated the description of each scene from the code that renders the frames. That lets me change the pacing of a sequence and regenerate the output.'],['A working render','A 30-second test at 1080 × 1920 and 60 fps produced 1,800 frames. Audio sync and motion quality are the next things to refine.']],links:[['Read the render notes','#post/frames']]},
 {id:'pi',name:'π Compute & Benchmark',status:'Prototype',category:'Python · Multiprocessing',
  desc:'A desktop calculator that records compute time, verification time and memory use.',
  notes:[['Timing the whole job','I built a Python interface with a separate process for the long calculation. On one five-million-digit run, calculation took 18.66 seconds and verification took another 40.96 seconds.'],['A smaller experiment','The Lab version calculates up to 2,000 decimal places with BigInt in your browser. It uses its own algorithm and timing.']],links:[['Calculate π','#lab/pi'],['Read the measurements','#post/digits']]},
 {id:'remote',name:'Xtreme IPTV Remote',status:'Prototype',category:'Android · Java',
  desc:'An Android remote prototype for a set-top box with a missing remote.',
  notes:[['The problem','A lost remote led me to experiment with controlling a compatible TV box from an Android phone on the same local network.'],['Development notes','This prototype builds on Vijayapardhu’s MIT-licensed xstream-remote project. I’m working on the pairing experience and home screen controls. Pairing still needs a device test.']]},
 {id:'go',name:'NEXUS Go',status:'Concept',tone:'gold',category:'Product design · Networking',
  desc:'A pocket-sized 5G router concept with a screen and selectable antenna configurations.',
  notes:[['Design brief','I’m exploring a small Wi-Fi hotspot that can run from its own battery or draw power over USB-C. The main constraints are heat, battery life and the cost of the modem.'],['Open question','Can a simpler antenna layout make the design affordable while keeping a stable connection? The hardware and performance targets still need testing.']]},
 {id:'mini',name:'NEXUS Mini',status:'Planned',tone:'gold',category:'Single-board computing',
  desc:'A compact storage server built around a Raspberry Pi and a custom enclosure.',
  notes:[['What I want to test','My laptop server works. A small single-board design would let me compare power consumption and sustained file transfers against that baseline.'],['First prototype','I plan to test drive power and cooling on the bench before committing to an enclosure.']]},
 {id:'xr',name:'EX.IGNOTO XR',status:'Research',tone:'gold',category:'Wearable interfaces',
  desc:'An early exploration of Android interfaces for smart eyewear.',
  notes:[['Design question','How little information does a display need to show for a quick glance to be useful? I’m exploring a single line of text, one action and a clear dismissal gesture.'],['Next step','I’d test readability and timing in a simulated display before attempting a hardware build.']]},
 {id:'study',name:'Bitshift & Viewpoint',status:'Private builds',category:'Education · Web',
  desc:'Two private study tools for computer science and source-based writing practice.',
  notes:[['Different answers, different feedback','Bitshift uses automatic scoring where an answer is unambiguous. Viewpoint gives longer written responses a model answer and a checklist for self-assessment.'],['Keeping your place','Timed attempts and draft answers survive a page reload. Both tools store progress in the browser. Access to the tools and study materials stays private.']]}
];
const posts=[
 {id:'phones',name:'I gave two phones one job. They got slower.',tag:'PocketCluster',
  lead:'The answer came back correct. The speedup was only 0.39×.',
  notes:[['One calculation, two workers','My first test was to count every prime below 200,000. Each phone worked on a different part of the range. One returned 8,392 primes and the other 9,592. Together they matched the expected 17,984.'],
  ['The result','The combined run took 1.659 seconds. I defined speedup as reference time divided by combined time, so a value below one means I lost time. That result alone doesn’t tell me where the time went.'],
  ['What I would change','I’d repeat the run on each phone separately, then record dispatch time, compute time and the wait for the last worker. I’d also increase the workload. If coordination is the problem, the larger jobs should fare better. The simulator lets you try that hypothesis with adjustable costs.']],links:[['Run the simulation','#lab/cluster']]},
 {id:'server',name:'Giving an old laptop a second life as a server',tag:'NEXUS',
  lead:'The best part of starting with a laptop was how little I needed to add.',
  notes:[['Start with one useful job','I wanted to move a file from one device to another without looking for a spare cable. A shared folder on an old laptop was a practical first test. I could work on it directly using the built-in keyboard and screen.'],
  ['Separate the files from the experiments','I kept shared data apart from the applications I was testing. When I change a service, I can check whether the shared folder still behaves as expected. A useful test is to write a small file, read it on a second device and check it again after a restart.'],
  ['What I’d measure next','A smaller machine would save space. Before replacing the laptop, I’d measure idle power and transfer speed over the same network with the same file. That would give NEXUS Mini a real target.']],links:[['Explore NEXUS','#lab/nexus']]},
 {id:'digits',name:'What took longer than calculating five million digits of π?',tag:'Benchmarking',
  lead:'Checking the result took over twice as long as computing it.',
  notes:[['Two timers','My Python benchmark calculated five million digits in 18.66 seconds on a Snapdragon laptop. Verification then ran for another 40.96 seconds.'],
  ['Where the time went','Together those two phases took 59.62 seconds. About 69% of that time went to verification. If I only displayed the calculation timer, someone waiting for a checked result would wonder where the other 41 seconds went.'],
  ['What I learned','Now I look for the point at which the result is actually useful. In this case I want both the digits and a check that I can trust them. The browser demo is a much smaller calculation and only times the calculation itself.']],links:[['Try the π calculator','#lab/pi']]},
 {id:'frames',name:'Rendering 1,800 frames for a 30-second video',tag:'EX.IGNOTO Studio',
  lead:'I wanted to change one moment in an animation and regenerate the whole clip from code.',
  notes:[['Start with the frame index','At 60 frames per second, a 30-second clip needs exactly 1,800 frames. I can place a transition at 10 seconds by starting it on frame 600, counting from zero. Every frame has a predictable place on the timeline.'],
  ['Separate the parts','I use Python to describe scenes and FFmpeg to produce the encoded video. Rendering the visuals without narration helped me check the motion independently before adding audio.'],
  ['A practical check','I compare the frame count with the expected length first. Then I check a visual cue near the start and another near the end. A constant audio offset and a gradually growing drift call for different fixes.']],links:[['Explore Studio','#project/studio']]}
];
