import React from 'react'
import { Composition, registerRoot } from 'remotion'
import { LaunchFilm, FPS, FRAMES } from './LaunchFilm'

const Root = () => <Composition id="EveryWord" component={LaunchFilm} width={1920} height={1080} fps={FPS} durationInFrames={FRAMES} />
registerRoot(Root)
