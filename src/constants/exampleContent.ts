/**
 * Example content for testing text processing
 * These examples cover different content types and complexity levels
 */

export interface ExampleContent {
  id: string
  title: string
  description: string
  category: 'technical' | 'academic' | 'news' | 'legal'
  text: string
}

export const exampleContents: ExampleContent[] = [
  {
    id: 'technical-docs',
    title: 'Technical Documentation',
    description: 'Complex API documentation with technical terminology',
    category: 'technical',
    text: `WebAssembly (abbreviated Wasm) is a binary instruction format for a stack-based virtual machine. Wasm is designed as a portable compilation target for programming languages, enabling deployment on the web for client and server applications. The WebAssembly specification defines an instruction set architecture (ISA) and a binary encoding that is suitable for shipping code on the web efficiently. WebAssembly aims to execute at native speed by taking advantage of common hardware capabilities available on a wide range of platforms.

WebAssembly describes a memory-safe, sandboxed execution environment that may even be implemented inside existing JavaScript virtual machines. When embedded in the web, WebAssembly will enforce the same-origin and permissions security policies of the browser. The design goals for WebAssembly include being fast, safe, portable, compact, and flexible enough to fit into web platform APIs.

The core language of WebAssembly is defined by a specification that includes the instruction set, binary format, and validation semantics. WebAssembly modules define functions, globals, memories, and tables. A module is a unit of compilation that can be instantiated to create an instance with its own isolated state. Modules can import and export functionality from other modules, enabling composition and code reuse.

WebAssembly's type system includes value types like integers and floating-point numbers, as well as reference types like function references and external references. The structured control flow includes blocks, loops, and conditionals with proper nesting that facilitates efficient compilation and validation. Instructions operate on values from an implicit operand stack, and functions are defined with typed parameters and return values.`,
  },
  {
    id: 'academic-paper',
    title: 'Academic Research Abstract',
    description: 'Formal academic writing with specialized vocabulary',
    category: 'academic',
    text: `The emergence of quantum computing represents a paradigm shift in computational methodologies, offering exponential advantages over classical computing architectures for specific problem domains. This research investigates the theoretical foundations and practical implementations of quantum algorithms, with particular emphasis on variational quantum eigensolvers (VQE) and their applications in quantum chemistry simulations.

Our methodology employs a hybrid quantum-classical optimization framework that leverages parameterized quantum circuits to approximate ground state energies of molecular Hamiltonians. The variational approach minimizes the expectation value of the Hamiltonian through iterative refinement of quantum circuit parameters, utilizing classical optimization algorithms to guide the quantum state preparation process.

Experimental validation was conducted using both quantum simulators and noisy intermediate-scale quantum (NISQ) devices, demonstrating the algorithm's resilience to hardware imperfections and decoherence effects. The results indicate that VQE implementations can achieve chemical accuracy for small molecular systems, with error mitigation techniques substantially improving the fidelity of computed energies.

Furthermore, we analyze the scalability constraints imposed by current quantum hardware limitations, including qubit connectivity, gate fidelity, and coherence times. The findings suggest that near-term quantum advantages in computational chemistry require continued advancements in error correction codes, quantum circuit optimization, and hybrid algorithm design. These developments have significant implications for drug discovery, materials science, and fundamental physics research, positioning quantum computing as a transformative technology for scientific computation.`,
  },
  {
    id: 'news-article',
    title: 'Technology News Article',
    description: 'Contemporary journalism style with moderate complexity',
    category: 'news',
    text: `Global technology companies are accelerating their investments in artificial intelligence infrastructure as demand for AI-powered services continues to surge across industries. Major cloud computing providers announced plans this week to expand their data center capacity specifically designed for training and deploying large language models and other machine learning systems.

Industry analysts estimate that capital expenditures on AI-specific hardware will exceed $150 billion over the next three years, representing a significant increase from previous technology investment cycles. The spending reflects growing recognition that AI capabilities have become critical competitive differentiators for businesses ranging from financial services to healthcare and manufacturing.

The infrastructure buildout focuses on specialized processors optimized for AI workloads, including graphics processing units (GPUs) and custom-designed AI accelerators. These systems require substantial power and cooling resources, prompting data center operators to develop new facility designs that can accommodate the increased energy density of AI computing clusters.

Environmental concerns have emerged alongside the rapid expansion, with sustainability advocates questioning the carbon footprint of large-scale AI training operations. In response, several companies have committed to powering their AI infrastructure with renewable energy sources and improving the efficiency of their algorithms to reduce computational requirements.

Meanwhile, governments in several countries are implementing policies to ensure domestic access to AI computing resources, viewing the technology as strategically important for economic competitiveness and national security. These initiatives include public-private partnerships to build sovereign AI infrastructure and research programs focused on developing more energy-efficient AI systems.`,
  },
  {
    id: 'legal-text',
    title: 'Legal Contract Excerpt',
    description: 'Dense legal language with formal structure',
    category: 'legal',
    text: `Pursuant to the terms and conditions set forth herein, the parties hereto agree to enter into this Agreement, effective as of the date first written above, whereby the provisions contained herein shall govern the rights, obligations, and responsibilities of each party with respect to the subject matter described below.

Notwithstanding any provision to the contrary contained in any prior agreement, understanding, or arrangement between the parties, whether written or oral, this Agreement constitutes the entire agreement between the parties concerning the subject matter hereof and supersedes all prior and contemporaneous agreements, representations, and understandings of the parties.

The obligations and liabilities of the parties arising under this Agreement shall survive the termination or expiration of this Agreement to the extent necessary to effectuate the intentions of the parties as expressed herein. No amendment, modification, or waiver of any provision of this Agreement shall be effective unless made in writing and signed by authorized representatives of both parties.

In the event that any provision of this Agreement is held to be invalid, illegal, or unenforceable in any respect, such invalidity, illegality, or unenforceability shall not affect any other provisions hereof, and this Agreement shall be construed as if such invalid, illegal, or unenforceable provision had never been contained herein, provided that such construction does not materially alter the intent of the parties as expressed in the remaining provisions.

Each party represents and warrants to the other that it has the full right, power, and authority to enter into this Agreement and to perform its obligations hereunder, and that the execution and performance of this Agreement does not and will not conflict with or result in any breach of any agreement to which it is a party or by which it is bound. The parties acknowledge that they have read this Agreement, understand its terms, and agree to be bound by its provisions.`,
  },
]

/**
 * Get example content by ID
 */
export const getExampleById = (id: string): ExampleContent | undefined => {
  return exampleContents.find((example) => example.id === id)
}

/**
 * Get all example content titles for dropdown menu
 */
export const getExampleTitles = (): Array<{ id: string; title: string; description: string }> => {
  return exampleContents.map(({ id, title, description }) => ({ id, title, description }))
}
