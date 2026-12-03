/*
  Portfolio content. The page renders from this one object, so it grows by
  adding entries to `work` or `projects`. Project diagrams live as frozen
  fragments in scripts/page/, not in this file.
*/
window.PORTFOLIO = {
  person: {
    linkedin: "https://www.linkedin.com/in/fernando-oliveira-software-engineer/",
    name: "Fernando Oliveira",
    title: "Senior Data & AI Engineer",
    tagline: "Data platforms and AI systems, built to run in production.",
    summary: "Real-time streaming, lakehouse and Snowflake and dbt architectures, and cost-aware AI data engineering.",
    location: "Fortaleza, Brazil. Working remotely with teams across the Americas and Europe.",
    cvLink: "cv/Fernando_Oliveira_CV.pdf",
    // Counted from the junior enterprise, 2020, to Nov 2026. Month of the 2020 start still to confirm.
    experience: "6+ years",
    experienceNote: "6+ years in data, counted from Feb 2020"
  },

  nav: [
    { label: "Work", href: "#work" },
    { label: "Projects", href: "#projects" },
    { label: "About", href: "#about" },
    { label: "Contact", href: "#contact" }
  ],

  work: [
    {
      company: "RHEI",
      role: "Data Engineer",
      meta: "contractor, remote, Canada",
      dates: "May 2025 to July 2026",
      // Source: CV Final, RHEI bullets 1, 2 and 4.
      bullets: [
        "Was the first data engineer on the social-media analytics platform behind Made, RHEI's AI product for content creators. Built it end to end: ingestion, lakehouse, streaming and AI enrichment.",
        "Built real-time ingestion from AWS (ECS, Celery, SQS, SNS) into Databricks with Autoloader, PySpark and Delta Lake, which turned raw YouTube and TikTok activity into analytics-ready data.",
        "Moved real-time LLM enrichment to Databricks ai_query Model Serving with response caching, which lowered OpenAI inference costs and removed a recurring cost-spike risk."
      ],
      line: "First data engineer on a social-media analytics platform: streaming ingestion, lakehouse and AI enrichment."
    },
    {
      company: "Wiley",
      role: "Senior Data Engineer",
      meta: "contractor, remote, United States",
      dates: "May 2024 to May 2025",
      // Source: CV Final, Wiley bullets 1 to 3.
      bullets: [
        "Led the migration from Snowflake to a Trino and dbt lakehouse, which cut annual infrastructure costs by tens of thousands of dollars.",
        "Built an ingestion engine (Spark, Airflow, Airbyte, Kubernetes) that cut onboarding time for new data sources by 80%.",
        "Deployed OpenMetadata on Kubernetes with automated lineage and quality profiling, which saved about $300k a year in storage and pipeline costs."
      ],
      line: "Led a move from Snowflake to a Trino and dbt lakehouse and built a faster ingestion engine."
    },
    {
      company: "Pluxee / Sodexo BRS",
      role: "Data Engineer",
      meta: "",
      dates: "Sept 2023 to May 2024",
      // Source: CV Final, Pluxee bullets 1 to 3.
      bullets: [
        "Led the cloud migration from AWS S3 to Azure (ADLS, Synapse), with Data Factory pipelines and CI/CD in Azure DevOps, which reduced storage costs by 25%.",
        "Moved two financial dashboards from Tableau to Synapse and Power BI, with data marts that made queries 40% faster.",
        "Worked with finance and operations to turn reporting requirements into dimensional models."
      ],
      line: "Led a cloud migration from AWS to Azure and rebuilt finance data marts."
    },
    {
      company: "XP Inc.",
      role: "Data Engineer",
      meta: "",
      dates: "June 2022 to Sept 2023",
      // Source: CV Final, XP bullets 1 to 3.
      bullets: [
        "As the team's only data engineer, delivered the data marts and pipelines that 20+ business units used for operational decisions.",
        "Designed star-schema data marts in Databricks SQL for self-service analytics across sales, operations and leadership.",
        "Cut processing time by 25% with Spark partitioning and incremental loads."
      ],
      line: "Data marts and pipelines for business units across sales, operations and leadership."
    },
    {
      company: "Vale",
      role: "Data Engineer",
      meta: "via DTI (consulting)",
      dates: "Dec 2021 to June 2022",
      // Source: CV Final, Vale bullet 1; Fernando's July 2026 CV revision (docx), Vale activities 2 and 3.
      bullets: [
        "Implemented an Azure streaming architecture (IoT Hub, Event Hub, Stream Analytics, Databricks) for real-time environmental monitoring.",
        "Designed the curated Delta Lake layer and the Power BI dashboards on top of it. This cut the delay between an out-of-range reading and its appearance in reports from hours to minutes."
      ],
      line: "Real-time environmental monitoring on Databricks and Azure streaming services."
    },
    {
      company: "Serasa Experian",
      role: "Junior Data Engineer",
      meta: "via DTI (consulting)",
      dates: "Apr 2021 to Dec 2021",
      // Source: CV Final, Serasa bullet 1; Fernando's July 2026 CV revision (docx), Serasa activity 2.
      bullets: [
        "Built end-to-end pipelines for the Black Friday dashboards that handled burst volumes during Brazil's largest e-commerce events.",
        "Built validation steps that reconciled dashboard figures against source systems while the event was live."
      ],
      line: "Pipelines for high-volume Black Friday dashboards."
    },
    {
      company: "AutoTech, junior enterprise",
      role: "Data Engineer",
      meta: "Mechatronics Engineering, IFCE",
      dates: "Feb 2020 to Apr 2021",
      // Source: Fernando's LinkedIn AutoTech entry (read by the parent agent, 29/11/2026), condensed and humanized.
      bullets: [
        "Co-founded the company and led data engineering, covering data modeling and data visualization with Power BI, Python and SQL.",
        "Built data solutions for construction companies that improved operational efficiency by 15% per building. Trained team members in Power BI and sold analytics dashboards to small businesses."
      ]
    }
  ],

  projects: [
    {
      name: "Pitwall",
      description: "An AI on-call engineer for data pipelines, evaluated against planted faults.",
      stack: "FastAPI, Python, Airflow, DuckDB, dbt, LLM agent",
      status: "In progress",
      links: [{ label: "GitHub", href: "https://github.com/Frndo1203/pitwall" }]
    },
    {
      name: "Forge",
      description: "A development-workflow plugin for Claude Code: dispatch, verify, correct.",
      stack: "Claude Code plugin",
      status: "Published, v1.2.0",
      links: [],
      noLink: "Private repository"
    },
    {
      name: "financas",
      description: "A personal finance tool on Open Finance data: a read-only sync, an analytics layer and an MCP server an assistant can query.",
      stack: "Python, DuckDB, MCP, OAuth, Fly.io, LLM categorizer",
      status: "Running, private",
      links: [],
      noLink: "Private repository"
    },
    {
      name: "pokemon-tcg",
      description: "Card collection tracker built as a data engineering design patterns lab.",
      stack: "Prefect, PostgreSQL, DuckDB, dbt, Evidence.dev",
      status: "Early stage",
      links: [{ label: "GitHub", href: "https://github.com/Frndo1203/pokemon-tcg" }]
    }
  ],

  // Earlier public repositories, grouped. One-liners come from each repo's README, description or folder layout.
  earlier: [
    {
      group: "Lakehouse and data engineering",
      repos: [
        { name: "universal_lakehouse", year: "2024", line: "A universal lakehouse with Apache XTable, MinIO, StarRocks and DeltaStreamer, interoperating Hudi, Iceberg and Delta tables." },
        { name: "llm_data_engineering", year: "2024", line: "LLMs that generate SQL queries and Airflow DAGs over a Postgres backend." }
      ]
    },
    {
      group: "Kubernetes",
      repos: [
        { name: "bigdata-infra-k8s", year: "2023", line: "Infrastructure as code for a big data environment on Kubernetes: kind or Amazon EKS, Spark images and the Spark Operator." },
        { name: "k8s-kafka", year: "2022", line: "An event-oriented architecture on AWS with Kubernetes and Kafka: EKS, Strimzi, Apache Pinot and ksqlDB." }
      ]
    },
    {
      group: "Cloud",
      repos: [
        { name: "data-platform", year: "2022", line: "A data platform stack in AWS CDK (Python) with data lake, DMS and Kinesis modules." },
        { name: "AWS-CDK", year: "2022", line: "AWS CDK infrastructure in Python with a CI/CD module." },
        { name: "Azure-Data-Lake", year: "2022", line: "Azure Data Factory definitions for a data lake: factory, linked services and an integration runtime." }
      ]
    }
  ],

  about: {
    paragraph: "I'm a data engineer with 6+ years of experience building production data platforms on Databricks, Spark, Snowflake, dbt and Airflow. I work as an embedded contract engineer with international teams. Much of my earlier work was with financial data, at XP Inc., Pluxee and Serasa Experian. At RHEI I was the first data engineer on the platform behind an AI product: a medallion lakehouse, streaming pipelines and LLM inference in production. I also build AI-agent tooling that speeds up how pipelines get built.",
    experience: "6+ years in data, since co-founding a junior enterprise at IFCE in February 2020",
    education: "B.Sc. Mechatronics Engineering, IFCE, 2017 to 2022",
    certifications: [
      "Databricks Certified Data Engineer Professional",
      "Astronomer Airflow Fundamentals",
      "Astronomer DAG Authoring"
    ],
    skills: ["Spark", "Databricks", "Snowflake", "dbt", "Airflow", "Trino", "AWS", "Azure", "Python", "SQL"]
  },

  contact: {
    line: "Email me or reach out on LinkedIn if you need a data engineer on your team.",
    links: [
      { label: "Email", text: "oliveirafer06@gmail.com", href: "mailto:oliveirafer06@gmail.com" },
      { label: "LinkedIn", text: "linkedin.com/in/fernando-oliveira-software-engineer", href: "https://www.linkedin.com/in/fernando-oliveira-software-engineer/" },
      { label: "GitHub", text: "github.com/Frndo1203", href: "https://github.com/Frndo1203" },
      { label: "Site", text: "frndo1203.github.io", href: "https://frndo1203.github.io/" }
    ],
    year: "2026"
  }
};
